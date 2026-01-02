import { parse } from 'csv-parse/sync';
import * as ss from 'simple-statistics';
import { supabase } from '@/lib/supabase';
import { getOrCreateSession } from '@/lib/session';
import { generateText } from '@/lib/ai';

interface CSVData {
  headers: string[];
  rows: Record<string, any>[];
  numericColumns: string[];
}

function parseCSV(csvContent: string): CSVData {
  const records = parse(csvContent, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  });

  if (records.length === 0) {
    throw new Error('CSV file is empty or could not be parsed');
  }

  const headers = Object.keys(records[0]);
  const rows = records as Record<string, any>[];

  // Identify numeric columns
  const numericColumns: string[] = [];
  for (const header of headers) {
    const sampleValues = rows.slice(0, Math.min(10, rows.length)).map(r => r[header]);
    const isNumeric = sampleValues.every(val => {
      if (val === null || val === undefined || val === '') return false;
      const num = Number(val);
      return !isNaN(num) && isFinite(num);
    });
    if (isNumeric && sampleValues.length > 0) {
      numericColumns.push(header);
    }
  }

  return { headers, rows, numericColumns };
}

function calculateStatistics(data: CSVData): Record<string, any> {
  const stats: Record<string, any> = {};

  for (const col of data.numericColumns) {
    const values = data.rows
      .map(row => {
        const val = Number(row[col]);
        return isNaN(val) ? null : val;
      })
      .filter((v): v is number => v !== null);

    if (values.length === 0) continue;

    stats[col] = {
      mean: ss.mean(values),
      median: ss.median(values),
      stdDev: ss.standardDeviation(values),
      min: ss.min(values),
      max: ss.max(values),
      count: values.length,
      q1: ss.quantile(values, 0.25),
      q3: ss.quantile(values, 0.75),
    };
  }

  return stats;
}

function detectAnomalies(data: CSVData, stats: Record<string, any>): Array<{ column: string; rowIndex: number; value: number; reason: string }> {
  const anomalies: Array<{ column: string; rowIndex: number; value: number; reason: string }> = [];

  for (const col of data.numericColumns) {
    if (!stats[col]) continue;

    const colStats = stats[col];
    const iqr = colStats.q3 - colStats.q1;
    const lowerBound = colStats.q1 - 1.5 * iqr;
    const upperBound = colStats.q3 + 1.5 * iqr;

    data.rows.forEach((row, idx) => {
      const val = Number(row[col]);
      if (isNaN(val)) return;

      if (val < lowerBound || val > upperBound) {
        anomalies.push({
          column: col,
          rowIndex: idx + 1,
          value: val,
          reason: val < lowerBound ? 'Below lower quartile threshold' : 'Above upper quartile threshold',
        });
      }
    });
  }

  return anomalies.slice(0, 10); // Limit to top 10
}

function detectTrends(data: CSVData, stats: Record<string, any>): Record<string, string> {
  const trends: Record<string, string> = {};

  for (const col of data.numericColumns) {
    if (!stats[col] || data.rows.length < 2) continue;

    const values = data.rows
      .map(row => {
        const val = Number(row[col]);
        return isNaN(val) ? null : val;
      })
      .filter((v): v is number => v !== null);

    if (values.length < 2) continue;

    // Simple linear regression to detect trend
    const n = values.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const xMean = ss.mean(x);
    const yMean = ss.mean(values);

    let numerator = 0;
    let denominator = 0;
    for (let i = 0; i < n; i++) {
      numerator += (x[i] - xMean) * (values[i] - yMean);
      denominator += Math.pow(x[i] - xMean, 2);
    }

    const slope = denominator !== 0 ? numerator / denominator : 0;

    if (slope > 0.01) {
      trends[col] = 'Upward trend';
    } else if (slope < -0.01) {
      trends[col] = 'Downward trend';
    } else {
      trends[col] = 'Stable';
    }
  }

  return trends;
}

export async function processDataAnalysis(
  input: string,
  sessionId?: string,
  file?: { buffer: Buffer; filename: string; type: string }
): Promise<string> {
  try {
    const actualSessionId = await getOrCreateSession('data-analysis', sessionId);

    // If file is provided, parse and analyze it
    if (file) {
      if (file.type !== 'text/csv' && !file.filename.endsWith('.csv')) {
        throw new Error('Only CSV files are supported');
      }

      const csvContent = file.buffer.toString('utf-8');
      const data = parseCSV(csvContent);

      // Store analysis metadata
      await supabase.from('analysis_metadata').insert({
        session_id: actualSessionId,
        analysis_type: 'csv',
        file_name: file.filename,
        columns: data.headers,
        row_count: data.rows.length,
        metadata: {
          numeric_columns: data.numericColumns,
        },
      });

      // Calculate statistics
      const stats = calculateStatistics(data);
      const anomalies = detectAnomalies(data, stats);
      const trends = detectTrends(data, stats);

      // Build analysis report
      let report = `📊 Data Analysis Report: ${file.filename}\n\n`;
      report += `Dataset Overview:\n`;
      report += `- Total rows: ${data.rows.length}\n`;
      report += `- Total columns: ${data.headers.length}\n`;
      report += `- Numeric columns: ${data.numericColumns.length}\n`;
      report += `- Column names: ${data.headers.join(', ')}\n\n`;

      if (data.numericColumns.length === 0) {
        return `${report}No numeric columns found in the dataset. Please upload a CSV file with numeric data for statistical analysis.`;
      }

      report += `Statistical Summary:\n`;
      report += `${'='.repeat(80)}\n`;
      report += `${'Column'.padEnd(20)} | ${'Mean'.padEnd(12)} | ${'Median'.padEnd(12)} | ${'Std Dev'.padEnd(12)} | ${'Min'.padEnd(12)} | ${'Max'.padEnd(12)}\n`;
      report += `${'-'.repeat(80)}\n`;

      for (const col of data.numericColumns) {
        if (!stats[col]) continue;
        const s = stats[col];
        report += `${col.substring(0, 18).padEnd(20)} | ${s.mean.toFixed(2).padEnd(12)} | ${s.median.toFixed(2).padEnd(12)} | ${s.stdDev.toFixed(2).padEnd(12)} | ${s.min.toFixed(2).padEnd(12)} | ${s.max.toFixed(2).padEnd(12)}\n`;
      }

      report += `\nTrend Analysis:\n`;
      for (const [col, trend] of Object.entries(trends)) {
        const trendIcon = trend === 'Upward trend' ? '↗️' : trend === 'Downward trend' ? '↘️' : '→';
        report += `${trendIcon} ${col}: ${trend}\n`;
      }

      if (anomalies.length > 0) {
        report += `\nAnomaly Detection:\n`;
        report += `Found ${anomalies.length} potential outliers:\n`;
        anomalies.slice(0, 5).forEach(anomaly => {
          report += `- Row ${anomaly.rowIndex}, Column "${anomaly.column}": ${anomaly.value.toFixed(2)} (${anomaly.reason})\n`;
        });
        if (anomalies.length > 5) {
          report += `... and ${anomalies.length - 5} more anomalies\n`;
        }
      } else {
        report += `\nAnomaly Detection:\n✅ No significant outliers detected\n`;
      }

      // Generate actionable recommendation using AI
      const recommendationPrompt = `Based on this data analysis:
- Dataset: ${file.filename}
- Rows: ${data.rows.length}
- Numeric columns: ${data.numericColumns.join(', ')}
- Key statistics: ${Object.keys(stats).slice(0, 3).map(col => `${col} (mean: ${stats[col].mean.toFixed(2)})`).join(', ')}
- Trends: ${Object.entries(trends).slice(0, 3).map(([col, trend]) => `${col}: ${trend}`).join(', ')}
- Anomalies: ${anomalies.length} detected

Provide ONE specific, actionable recommendation based on the actual data. Reference real column names and values. Be concrete and specific.`;

      const recommendation = await generateText(
        recommendationPrompt,
        'You are a data analyst. Provide ONE specific, actionable recommendation based on real data. Reference actual column names and values. Do not invent metrics.',
        0.7
      );

      report += `\nActionable Recommendation:\n${recommendation}\n`;

      return report;
    }

    // If no file, check if there's existing data
    if (!input || input.trim().length === 0) {
      return 'Please upload a CSV file for analysis, or describe what analysis you need.';
    }

    // Check for existing analysis
    const { data: existingAnalysis } = await supabase
      .from('analysis_metadata')
      .select('*')
      .eq('session_id', actualSessionId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (!existingAnalysis) {
      return 'No data file found. Please upload a CSV file first to perform analysis.';
    }

    // Use AI to answer questions about the data
    const analysisContext = `Previous analysis context:
- File: ${existingAnalysis.file_name}
- Columns: ${(existingAnalysis.columns as string[]).join(', ')}
- Row count: ${existingAnalysis.row_count}
- Numeric columns: ${(existingAnalysis.metadata as any).numeric_columns?.join(', ') || 'N/A'}

User question: ${input}

Answer based on the actual data structure and columns. Reference real column names. If the answer requires data that isn't available, say so clearly.`;

    const answer = await generateText(
      analysisContext,
      'You are a data analyst. Answer questions based on the actual data structure. Reference real column names. Do not invent data or metrics. If information is not available, say so clearly.',
      0.7
    );

    return answer;
  } catch (error) {
    console.error('Data Analysis error:', error);
    throw new Error(error instanceof Error ? error.message : 'Failed to process data analysis request');
  }
}

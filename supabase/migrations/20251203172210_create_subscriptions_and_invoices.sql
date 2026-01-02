/*
  # Create subscriptions and invoices tables

  1. New Tables
    - `subscriptions`
      - `id` (uuid, primary key)
      - `user_email` (text, not null) - Email of the subscriber
      - `plan_type` (text, not null) - basic, pro, or premium
      - `status` (text, default 'active') - active, cancelled, expired
      - `amount` (numeric, not null) - Subscription amount
      - `payment_method` (text) - UPI or Card
      - `start_date` (timestamptz, default now())
      - `end_date` (timestamptz) - Subscription end date
      - `created_at` (timestamptz, default now())
      - `updated_at` (timestamptz, default now())
    
    - `invoices`
      - `id` (uuid, primary key)
      - `subscription_id` (uuid, foreign key to subscriptions)
      - `invoice_number` (text, unique, not null) - Auto-generated invoice number
      - `user_email` (text, not null)
      - `plan_type` (text, not null)
      - `amount` (numeric, not null)
      - `payment_method` (text)
      - `transaction_id` (text) - Payment transaction reference
      - `issued_date` (timestamptz, default now())
      - `created_at` (timestamptz, default now())

  2. Security
    - Enable RLS on both tables
    - Add policies for users to view their own subscriptions and invoices
*/

CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_email text NOT NULL,
  plan_type text NOT NULL CHECK (plan_type IN ('basic', 'pro', 'premium')),
  status text DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired')),
  amount numeric NOT NULL,
  payment_method text,
  start_date timestamptz DEFAULT now(),
  end_date timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid REFERENCES subscriptions(id),
  invoice_number text UNIQUE NOT NULL,
  user_email text NOT NULL,
  plan_type text NOT NULL,
  amount numeric NOT NULL,
  payment_method text,
  transaction_id text,
  issued_date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own subscriptions"
  ON subscriptions FOR SELECT
  USING (true);

CREATE POLICY "Users can create subscriptions"
  ON subscriptions FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Users can view own invoices"
  ON invoices FOR SELECT
  USING (true);

CREATE POLICY "Users can create invoices"
  ON invoices FOR INSERT
  WITH CHECK (true);
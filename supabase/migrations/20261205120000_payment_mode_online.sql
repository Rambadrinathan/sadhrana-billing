-- Company guests pay by bank transfer, which is neither UPI, cash nor card.
-- Invoices printed CASH for an online payment because there was nothing else
-- to choose. Add 'online' alongside the existing three.
alter table public.bills drop constraint if exists bills_payment_mode_check;
alter table public.bills add constraint bills_payment_mode_check
  check (payment_mode is null or payment_mode in ('upi', 'cash', 'card', 'online'));

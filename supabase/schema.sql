-- DealDrop Supabase schema: channels, deals, subscriptions, notifications, price alerts
-- Run this in Supabase SQL Editor. Adjust RLS as needed for your auth (e.g. auth.uid()).

-- ─────────────────────────────────────────────────────────────────────────────
-- 1. CHANNELS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    avatar_url TEXT,
    created_by UUID NOT NULL,
    creator_username TEXT,
    subscriber_count INTEGER NOT NULL DEFAULT 0,
    deal_count INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_channels_created_by ON public.channels(created_by);
CREATE INDEX IF NOT EXISTS idx_channels_is_active ON public.channels(is_active);
CREATE INDEX IF NOT EXISTS idx_channels_subscriber_count ON public.channels(subscriber_count DESC);

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. CHANNEL SUBSCRIPTIONS
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.channel_subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    subscribed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE(channel_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_channel_subscriptions_user ON public.channel_subscriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_channel_subscriptions_channel ON public.channel_subscriptions(channel_id);

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. DEALS (ensure channel_id exists)
-- ─────────────────────────────────────────────────────────────────────────────
-- If deals table already exists, only add column if missing:
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'deals' AND column_name = 'channel_id'
    ) THEN
        ALTER TABLE public.deals ADD COLUMN channel_id UUID REFERENCES public.channels(id) ON DELETE SET NULL;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_deals_channel_id ON public.deals(channel_id);
CREATE INDEX IF NOT EXISTS idx_deals_created_at ON public.deals(created_at DESC);

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. USER NOTIFICATIONS (channel deal alerts, price drops, etc.)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.user_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('channel_deal', 'price_alert', 'promo', 'system')),
    title TEXT NOT NULL,
    body TEXT,
    data JSONB DEFAULT '{}',
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_user_notifications_user ON public.user_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_user_notifications_read ON public.user_notifications(user_id, read_at);
CREATE INDEX IF NOT EXISTS idx_user_notifications_created ON public.user_notifications(created_at DESC);

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. PRODUCT PRICE ALERTS (optional – for “notify when price drops”)
-- ─────────────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.product_price_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    product_url TEXT,
    product_id TEXT,
    title TEXT,
    target_price NUMERIC,
    platform TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    notified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_price_alerts_user ON public.product_price_alerts(user_id);
CREATE INDEX IF NOT EXISTS idx_product_price_alerts_active ON public.product_price_alerts(user_id, is_active);

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. TRIGGER: Create notifications for subscribers when a deal is posted to a channel
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.notify_channel_subscribers()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    ch RECORD;
    sub RECORD;
BEGIN
    IF NEW.channel_id IS NULL THEN
        RETURN NEW;
    END IF;

    SELECT name INTO ch FROM public.channels WHERE id = NEW.channel_id;
    IF ch.name IS NULL THEN
        RETURN NEW;
    END IF;

    FOR sub IN SELECT user_id FROM public.channel_subscriptions WHERE channel_id = NEW.channel_id
    LOOP
        INSERT INTO public.user_notifications (user_id, type, title, body, data)
        VALUES (
            sub.user_id,
            'channel_deal',
            'New deal in ' || ch.name,
            LEFT(NEW.title, 200),
            jsonb_build_object('deal_id', NEW.id, 'channel_id', NEW.channel_id, 'channel_name', ch.name)
        );
    END LOOP;

    UPDATE public.channels SET deal_count = deal_count + 1, updated_at = now() WHERE id = NEW.channel_id;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_deal_insert_notify ON public.deals;
CREATE TRIGGER on_deal_insert_notify
    AFTER INSERT ON public.deals
    FOR EACH ROW
    EXECUTE PROCEDURE public.notify_channel_subscribers();

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. TRIGGER: Update channel deal_count when deal is deleted
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.on_deal_delete_channel_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF OLD.channel_id IS NOT NULL THEN
        UPDATE public.channels SET deal_count = GREATEST(0, deal_count - 1), updated_at = now() WHERE id = OLD.channel_id;
    END IF;
    RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS on_deal_delete_channel ON public.deals;
CREATE TRIGGER on_deal_delete_channel
    AFTER DELETE ON public.deals
    FOR EACH ROW
    EXECUTE PROCEDURE public.on_deal_delete_channel_count();

-- ─────────────────────────────────────────────────────────────────────────────
-- 8. SUBSCRIBER COUNT: update when subscription added/removed
-- ─────────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.update_channel_subscriber_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE public.channels SET subscriber_count = subscriber_count + 1, updated_at = now() WHERE id = NEW.channel_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE public.channels SET subscriber_count = GREATEST(0, subscriber_count - 1), updated_at = now() WHERE id = OLD.channel_id;
    END IF;
    RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS on_channel_subscription_change ON public.channel_subscriptions;
CREATE TRIGGER on_channel_subscription_change
    AFTER INSERT OR DELETE ON public.channel_subscriptions
    FOR EACH ROW
    EXECUTE PROCEDURE public.update_channel_subscriber_count();

-- ─────────────────────────────────────────────────────────────────────────────
-- 9. RLS (enable and add policies as needed for your auth)
-- ─────────────────────────────────────────────────────────────────────────────
ALTER TABLE public.channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.channel_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_price_alerts ENABLE ROW LEVEL SECURITY;

-- Channels: public read, insert/update/delete for own
DROP POLICY IF EXISTS "Channels read" ON public.channels;
DROP POLICY IF EXISTS "Channels insert" ON public.channels;
DROP POLICY IF EXISTS "Channels update" ON public.channels;
DROP POLICY IF EXISTS "Channels delete" ON public.channels;
CREATE POLICY "Channels read" ON public.channels FOR SELECT USING (true);
CREATE POLICY "Channels insert" ON public.channels FOR INSERT WITH CHECK (true);
CREATE POLICY "Channels update" ON public.channels FOR UPDATE USING (true);
CREATE POLICY "Channels delete" ON public.channels FOR DELETE USING (true);

-- Subscriptions: users manage own
DROP POLICY IF EXISTS "Subscriptions read" ON public.channel_subscriptions;
DROP POLICY IF EXISTS "Subscriptions insert" ON public.channel_subscriptions;
DROP POLICY IF EXISTS "Subscriptions delete" ON public.channel_subscriptions;
CREATE POLICY "Subscriptions read" ON public.channel_subscriptions FOR SELECT USING (true);
CREATE POLICY "Subscriptions insert" ON public.channel_subscriptions FOR INSERT WITH CHECK (true);
CREATE POLICY "Subscriptions delete" ON public.channel_subscriptions FOR DELETE USING (true);

-- Notifications: user sees own
DROP POLICY IF EXISTS "Notifications read" ON public.user_notifications;
DROP POLICY IF EXISTS "Notifications update" ON public.user_notifications;
DROP POLICY IF EXISTS "Notifications insert" ON public.user_notifications;
CREATE POLICY "Notifications read" ON public.user_notifications FOR SELECT USING (true);
CREATE POLICY "Notifications update" ON public.user_notifications FOR UPDATE USING (true);
CREATE POLICY "Notifications insert" ON public.user_notifications FOR INSERT WITH CHECK (true);

-- Price alerts: user manages own
DROP POLICY IF EXISTS "Price alerts read" ON public.product_price_alerts;
DROP POLICY IF EXISTS "Price alerts insert" ON public.product_price_alerts;
DROP POLICY IF EXISTS "Price alerts update" ON public.product_price_alerts;
DROP POLICY IF EXISTS "Price alerts delete" ON public.product_price_alerts;
CREATE POLICY "Price alerts read" ON public.product_price_alerts FOR SELECT USING (true);
CREATE POLICY "Price alerts insert" ON public.product_price_alerts FOR INSERT WITH CHECK (true);
CREATE POLICY "Price alerts update" ON public.product_price_alerts FOR UPDATE USING (true);
CREATE POLICY "Price alerts delete" ON public.product_price_alerts FOR DELETE USING (true);

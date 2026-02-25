# 📧 How to Get Your Brevo API Key

## Step 1: Create Brevo Account
1. Go to https://www.brevo.com/
2. Click "Sign up free"
3. Fill in your details (no credit card required!)
4. Verify your email

## Step 2: Get Your API Key
1. Log in to your Brevo account
2. Click on your name (top right) → "SMTP & API"
3. Click on "API Keys" tab
4. Click "Generate a new API key"
5. Give it a name like "DealDrop OTP"
6. Copy the API key (it starts with "xkeysib-...")

## Step 3: Add to Your .env File
Add this line to your `.env` file in the backend folder:

```
BREVO_API_KEY=xkeysib-your-actual-api-key-here
```

## Step 4: Test It
Run the test script:
```bash
python test_brevo.py
```

## ✅ Benefits of Brevo:
- 300 emails/day FREE
- Works with ANY email address
- No domain verification needed for testing
- Reliable delivery
- Easy to use

## 🎯 Free Tier Limits:
- 300 emails per day
- Unlimited contacts
- No credit card required
- Perfect for development and testing!

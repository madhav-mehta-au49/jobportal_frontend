# GTM Google Console Configuration Steps

## 🎯 Quick Setup Guide for GTM Container: GTM-KPXCW62P

Follow these exact steps in Google Tag Manager console.

---

## Step 1: Access GTM Container

1. Open browser → Go to https://tagmanager.google.com
2. Sign in with your Google account
3. Select your GTM account
4. Click on container **GTM-KPXCW62P**

---

## Step 2: Enable Built-in Variables (2 minutes)

1. Click **Variables** in left sidebar
2. Click **Configure** button (Built-in Variables section)
3. Enable these checkboxes:

**Page Variables:**
- ✅ Page URL
- ✅ Page Hostname  
- ✅ Page Path
- ✅ Referrer
- ✅ Page Title

**Click Variables:**
- ✅ Click Element
- ✅ Click Classes
- ✅ Click ID
- ✅ Click Target
- ✅ Click Text
- ✅ Click URL

**Form Variables:**
- ✅ Form Element
- ✅ Form Classes
- ✅ Form ID

**Error Variables:**
- ✅ Error Message
- ✅ Error URL
- ✅ Error Line

**Utilities:**
- ✅ Container ID
- ✅ Debug Mode

4. Click anywhere outside modal to save

---

## Step 3: Create Data Layer Variables (10 minutes)

Click **Variables** → **New** (under User-Defined Variables) → Create each:

### User Variables

**Variable 1: DL - User ID**
```
Name: DL - User ID
Type: Data Layer Variable
Data Layer Variable Name: user_id
Default Value: (leave empty)
```
Click **Save**

**Variable 2: DL - User Type**
```
Name: DL - User Type
Type: Data Layer Variable
Data Layer Variable Name: user_type
Default Value: guest
```
Click **Save**

**Variable 3: DL - User Email**
```
Name: DL - User Email
Type: Data Layer Variable
Data Layer Variable Name: user_email
Default Value: (leave empty)
```
Click **Save**

### Job Variables

**Variable 4: DL - Job ID**
```
Name: DL - Job ID
Type: Data Layer Variable
Data Layer Variable Name: job_id
Default Value: (leave empty)
```
Click **Save**

**Variable 5: DL - Job Title**
```
Name: DL - Job Title
Type: Data Layer Variable
Data Layer Variable Name: job_title
Default Value: (leave empty)
```
Click **Save**

**Variable 6: DL - Job Category**
```
Name: DL - Job Category
Type: Data Layer Variable
Data Layer Variable Name: job_category
Default Value: (leave empty)
```
Click **Save**

**Variable 7: DL - Company Name**
```
Name: DL - Company Name
Type: Data Layer Variable
Data Layer Variable Name: company_name
Default Value: (leave empty)
```
Click **Save**

### Transaction Variables

**Variable 8: DL - Transaction ID**
```
Name: DL - Transaction ID
Type: Data Layer Variable
Data Layer Variable Name: transaction_id
Default Value: (leave empty)
```
Click **Save**

**Variable 9: DL - Transaction Value**
```
Name: DL - Transaction Value
Type: Data Layer Variable
Data Layer Variable Name: value
Default Value: 0
```
Click **Save**

**Variable 10: DL - Currency**
```
Name: DL - Currency
Type: Data Layer Variable
Data Layer Variable Name: currency
Default Value: INR
```
Click **Save**

**Variable 11: DL - Payment Method**
```
Name: DL - Payment Method
Type: Data Layer Variable
Data Layer Variable Name: payment_method
Default Value: (leave empty)
```
Click **Save**

### Search Variables

**Variable 12: DL - Search Term**
```
Name: DL - Search Term
Type: Data Layer Variable
Data Layer Variable Name: search_term
Default Value: (leave empty)
```
Click **Save**

**Variable 13: DL - Results Count**
```
Name: DL - Results Count
Type: Data Layer Variable
Data Layer Variable Name: results_count
Default Value: 0
```
Click **Save**

---

## Step 4: Create Constant Variables (2 minutes)

**Variable 14: CONST - GA4 Measurement ID**
```
Name: CONST - GA4 Measurement ID
Type: Constant
Value: G-XXXXXXXXXX  ← Replace with your actual GA4 ID
```
Click **Save**

**Variable 15: CONST - FB Pixel ID**
```
Name: CONST - FB Pixel ID
Type: Constant
Value: 000000000000000  ← Replace with your actual FB Pixel ID
```
Click **Save**

---

## Step 5: Create Triggers (15 minutes)

Click **Triggers** → **New** → Create each:

### Page View Triggers

**Trigger 1: All Pages**
```
Name: All Pages
Type: Page View
Trigger fires on: All Pages
```
Click **Save**

**Trigger 2: Job Detail View**
```
Name: Job Detail View
Type: Page View - DOM Ready
Trigger fires on: Some Pages
Condition: Page Path | matches RegEx | ^/user/jobs/\d+
```
Click **Save**

**Trigger 3: Dashboard View**
```
Name: Dashboard View
Type: Page View - DOM Ready
Trigger fires on: Some Pages
Condition: Page Path | contains | /dashboard
```
Click **Save**

### Custom Event Triggers

**Trigger 4: User Registration**
```
Name: User Registration
Type: Custom Event
Event name: sign_up
Trigger fires on: All Custom Events
```
Click **Save**

**Trigger 5: User Login**
```
Name: User Login
Type: Custom Event
Event name: login
Trigger fires on: All Custom Events
```
Click **Save**

**Trigger 6: Job Viewed**
```
Name: Job Viewed
Type: Custom Event
Event name: job_view
Trigger fires on: All Custom Events
```
Click **Save**

**Trigger 7: Job Search**
```
Name: Job Search
Type: Custom Event
Event name: search
Trigger fires on: All Custom Events
```
Click **Save**

**Trigger 8: Job Application**
```
Name: Job Application
Type: Custom Event
Event name: job_apply
Trigger fires on: All Custom Events
```
Click **Save**

**Trigger 9: Job Saved**
```
Name: Job Saved
Type: Custom Event
Event name: job_save
Trigger fires on: All Custom Events
```
Click **Save**

**Trigger 10: Purchase Complete**
```
Name: Purchase Complete
Type: Custom Event
Event name: purchase
Trigger fires on: All Custom Events
```
Click **Save**

**Trigger 11: Checkout Started**
```
Name: Checkout Started
Type: Custom Event
Event name: begin_checkout
Trigger fires on: All Custom Events
```
Click **Save**

### Scroll Triggers

**Trigger 12: Scroll Depth**
```
Name: Scroll Depth
Type: Scroll Depth
Vertical Scroll Depths: 25,50,75,100  ← Enter all 4 values separated by commas
Trigger fires on: All Pages
```
Click **Save**

---

## Step 6: Create GA4 Tags (10 minutes)

Click **Tags** → **New** → Create each:

### Core GA4 Tag

**Tag 1: GA4 - Configuration**
```
Name: GA4 - Configuration
Type: Google Analytics: GA4 Configuration
Measurement ID: {{CONST - GA4 Measurement ID}}  ← Click + icon, select your variable

Configuration Settings → Fields to Set:
  - user_id: {{DL - User ID}}
  - user_type: {{DL - User Type}}

Triggering: All Pages
```
Click **Save**

### GA4 Event Tags

**Tag 2: GA4 - User Registration**
```
Name: GA4 - User Registration
Type: Google Analytics: GA4 Event
Configuration Tag: {{GA4 - Configuration}}
Event Name: sign_up

Event Parameters:
  - method: email
  - user_type: {{DL - User Type}}

Triggering: User Registration
```
Click **Save**

**Tag 3: GA4 - User Login**
```
Name: GA4 - User Login
Type: Google Analytics: GA4 Event
Configuration Tag: {{GA4 - Configuration}}
Event Name: login

Event Parameters:
  - method: email
  - user_id: {{DL - User ID}}
  - user_type: {{DL - User Type}}

Triggering: User Login
```
Click **Save**

**Tag 4: GA4 - Job View**
```
Name: GA4 - Job View
Type: Google Analytics: GA4 Event
Configuration Tag: {{GA4 - Configuration}}
Event Name: view_item

Event Parameters:
  - item_id: {{DL - Job ID}}
  - item_name: {{DL - Job Title}}
  - item_category: {{DL - Job Category}}
  - item_brand: {{DL - Company Name}}

Triggering: Job Viewed
```
Click **Save**

**Tag 5: GA4 - Job Search**
```
Name: GA4 - Job Search
Type: Google Analytics: GA4 Event
Configuration Tag: {{GA4 - Configuration}}
Event Name: search

Event Parameters:
  - search_term: {{DL - Search Term}}

Triggering: Job Search
```
Click **Save**

**Tag 6: GA4 - Job Application**
```
Name: GA4 - Job Application
Type: Google Analytics: GA4 Event
Configuration Tag: {{GA4 - Configuration}}
Event Name: generate_lead

Event Parameters:
  - job_id: {{DL - Job ID}}
  - job_title: {{DL - Job Title}}
  - company_name: {{DL - Company Name}}

Triggering: Job Application
```
Click **Save**

**Tag 7: GA4 - Purchase**
```
Name: GA4 - Purchase
Type: Google Analytics: GA4 Event
Configuration Tag: {{GA4 - Configuration}}
Event Name: purchase

Event Parameters:
  - transaction_id: {{DL - Transaction ID}}
  - value: {{DL - Transaction Value}}
  - currency: {{DL - Currency}}
  - payment_method: {{DL - Payment Method}}

Triggering: Purchase Complete
```
Click **Save**

**Tag 8: GA4 - Scroll Depth**
```
Name: GA4 - Scroll Depth
Type: Google Analytics: GA4 Event
Configuration Tag: {{GA4 - Configuration}}
Event Name: scroll

Event Parameters:
  - scroll_depth: {{Scroll Depth Threshold}}

Triggering: Scroll Depth
```
Click **Save**

---

## Step 7: Create Facebook Pixel Tags (5 minutes)

**Tag 9: FB Pixel - Base Code**
```
Name: FB Pixel - Base Code
Type: Custom HTML

HTML Code (copy-paste this):
```html
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '{{CONST - FB Pixel ID}}');
fbq('track', 'PageView');
</script>
<noscript>
<img height="1" width="1" style="display:none"
src="https://www.facebook.com/tr?id={{CONST - FB Pixel ID}}&ev=PageView&noscript=1"/>
</noscript>
```
```
Triggering: All Pages
Advanced Settings → Tag firing options: Once per page
```
Click **Save**

**Tag 10: FB Pixel - Lead (Application)**
```
Name: FB Pixel - Lead
Type: Custom HTML

HTML Code:
```html
<script>
fbq('track', 'Lead', {
  content_name: '{{DL - Job Title}}',
  content_category: 'Job Application',
  value: 0,
  currency: 'INR'
});
</script>
```
```
Triggering: Job Application
```
Click **Save**

**Tag 11: FB Pixel - Purchase**
```
Name: FB Pixel - Purchase
Type: Custom HTML

HTML Code:
```html
<script>
fbq('track', 'Purchase', {
  value: {{DL - Transaction Value}},
  currency: '{{DL - Currency}}',
  transaction_id: '{{DL - Transaction ID}}'
});
</script>
```
```
Triggering: Purchase Complete
```
Click **Save**

**Tag 12: FB Pixel - CompleteRegistration**
```
Name: FB Pixel - Registration
Type: Custom HTML

HTML Code:
```html
<script>
fbq('track', 'CompleteRegistration', {
  status: 'success',
  user_type: '{{DL - User Type}}'
});
</script>
```
```
Triggering: User Registration
```
Click **Save**

---

## Step 8: Test in Preview Mode (10 minutes)

1. Click **Preview** button (top right corner)
2. Enter your website URL: `http://localhost:3001`
3. Click **Connect**

### What to Test:

**✅ Basic Page View**
- Navigate to homepage
- Check "Tags Fired" section → Should see:
  - GA4 - Configuration ✓
  - FB Pixel - Base Code ✓

**✅ Job View**
- Go to http://localhost:3001/gtm-test
- Click "Test Job View" button
- Check GTM debugger → Should see:
  - Job Viewed trigger fired ✓
  - GA4 - Job View tag fired ✓
  - Variables populated (job_id, job_title) ✓

**✅ Job Application**
- Click "Test Job Apply" button
- Check debugger → Should see:
  - Job Application trigger fired ✓
  - GA4 - Job Application tag fired ✓
  - FB Pixel - Lead tag fired ✓

**✅ Purchase**
- Click "Test Purchase" button
- Check debugger → Should see:
  - Purchase Complete trigger fired ✓
  - GA4 - Purchase tag fired ✓
  - FB Pixel - Purchase tag fired ✓

**✅ Scroll Depth**
- Scroll down any page
- Check debugger → Should see:
  - Scroll Depth trigger fired at 25%, 50%, 75%, 100% ✓
  - GA4 - Scroll Depth tag fired ✓

### Debug Checklist:
- [ ] All page view tags fire on every page
- [ ] Custom events trigger correctly
- [ ] Variables show correct values (not "undefined")
- [ ] No error tags in "Tags Not Fired" section
- [ ] GA4 events visible in browser console (with debug mode)
- [ ] FB Pixel events visible in console

---

## Step 9: Verify in GA4 (5 minutes)

1. Open new tab → Go to https://analytics.google.com
2. Select your GA4 property
3. Go to **Reports** → **Realtime**
4. Keep your website open in another tab
5. Perform actions (click buttons, scroll, etc.)
6. Should see events appearing in real-time:
   - page_view
   - sign_up
   - login
   - view_item
   - generate_lead
   - purchase

---

## Step 10: Verify Facebook Pixel (5 minutes)

### Install Facebook Pixel Helper:
1. Go to Chrome Web Store
2. Search "Facebook Pixel Helper"
3. Install extension

### Test:
1. Go to your website: http://localhost:3001
2. Click Pixel Helper icon (top right)
3. Should show:
   - ✅ Pixel Found
   - ✅ PageView event
   
4. Trigger events (application, purchase)
5. Should show in Pixel Helper:
   - ✅ Lead event
   - ✅ Purchase event
   - ✅ CompleteRegistration event

---

## Step 11: Publish Container (2 minutes)

**⚠️ Only do this after testing is successful!**

1. Click **Submit** button (top right)
2. Fill in version details:
```
Version Name: Initial GTM Setup v1.0
Version Description: 
- Configured GA4 tracking
- Added Facebook Pixel
- Created 15 variables
- Created 12 triggers
- Created 12 tags
- Tested all core events
```
3. Click **Publish** button (top right)

### Post-Publishing:
1. Clear GTM preview mode
2. Visit your website normally
3. Check GA4 Realtime reports
4. Check Facebook Events Manager
5. Monitor for 24 hours

---

## 🎯 Checklist Summary

### Variables (15 total)
- [x] Built-in variables enabled (18 items)
- [x] User variables (3): user_id, user_type, user_email
- [x] Job variables (4): job_id, job_title, job_category, company_name
- [x] Transaction variables (4): transaction_id, value, currency, payment_method
- [x] Search variables (2): search_term, results_count
- [x] Constants (2): GA4 ID, FB Pixel ID

### Triggers (12 total)
- [x] Page view triggers (3)
- [x] Custom event triggers (8)
- [x] Scroll depth trigger (1)

### Tags (12 total)
- [x] GA4 Configuration (1)
- [x] GA4 Event tags (7)
- [x] Facebook Pixel tags (4)

---

## 🚨 Common Issues & Fixes

**Issue: Variables showing "undefined"**
- Fix: Check dataLayer push in your code
- Fix: Verify variable names match exactly

**Issue: Triggers not firing**
- Fix: Check trigger conditions (RegEx, page path)
- Fix: Verify event name matches dataLayer push

**Issue: Tags not firing**
- Fix: Check trigger is attached to tag
- Fix: Verify no blocking triggers

**Issue: GA4 events not showing**
- Fix: Wait 5-10 minutes for initial data
- Fix: Check GA4 Measurement ID is correct
- Fix: Use DebugView instead of Realtime

**Issue: FB Pixel not loading**
- Fix: Check Pixel ID is correct
- Fix: Verify base code loads first
- Fix: Check browser console for errors

---

## 📞 Support

**GTM Documentation:**
https://support.google.com/tagmanager

**GA4 Documentation:**
https://support.google.com/analytics/answer/9744165

**FB Pixel Documentation:**
https://developers.facebook.com/docs/meta-pixel

---

**⏱️ Total Setup Time: ~60 minutes**

Follow each step in order. Don't skip testing before publishing!

**Your GTM Container: GTM-KPXCW62P is ready! 🚀**

# Launching meetstoco.com

The `meetstoco-site` folder is the whole website. It's plain HTML, CSS and a little JavaScript, so any static host can serve it. These steps use Cloudflare Pages, which the product spec already plans to use for the web app.

## 1. Create the sign-up sheet (about 3 minutes)

1. Make a new Google Sheet called **Stoco website sign-ups**.
2. Open **Extensions › Apps Script**, delete what's there, paste in the script below, and click **Save**.
3. Click **Deploy › New deployment**, click the gear, and choose **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone** (visitors aren't signed in to Google, so this is what lets the form post)
4. Click **Deploy**, approve the permissions it asks for, and copy the **Web app URL** (it ends in `/exec`).
5. Open `site.js` in the site folder and paste that URL between the quotes on this line:
   `var SHEET_URL = '';`
   (Or send me the URL and I'll do it.)

Each form gets its own tab: `waitlist` and `pilot`. To get an email for each pilot enquiry, put your address in `NOTIFY` in the script and deploy again (**Deploy › Manage deployments › Edit › New version**).

Until the URL is in place, the forms still work: they offer the visitor a ready-written email to hello@ or care@meetstoco.com.

```javascript
/**
 * Stoco website sign-ups → this Google Sheet.
 * Setup: Extensions > Apps Script, paste this, Save, then Deploy > New deployment >
 * type "Web app", Execute as "Me", Who has access "Anyone". Copy the /exec URL.
 * Each form gets its own tab: "waitlist" and "pilot".
 */
var COLUMNS = {
  waitlist: ['Received', 'Email', 'Page'],
  pilot: ['Received', 'Name', 'Organisation', 'Email', 'Sites', 'Page']
};
var NOTIFY = ''; // optional: your email address, to get an email for each pilot enquiry

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents);
    var kind = d.kind === 'pilot' ? 'pilot' : 'waitlist';
    var email = String(d.email || '').trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || d.website) return ok();
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sh = ss.getSheetByName(kind) || ss.insertSheet(kind);
    if (sh.getLastRow() === 0) { sh.appendRow(COLUMNS[kind]); sh.setFrozenRows(1); }
    var clean = function (v) { v = String(v || '').slice(0, 500); return /^[=+\-@]/.test(v) ? "'" + v : v; };
    var row = kind === 'pilot'
      ? [new Date(), clean(d.name), clean(d.organisation), clean(email), clean(d.sites), clean(d.page)]
      : [new Date(), clean(email), clean(d.page)];
    sh.appendRow(row);
    if (kind === 'pilot' && NOTIFY) {
      MailApp.sendEmail(NOTIFY, 'New Stoco pilot enquiry: ' + clean(d.organisation),
        'Name: ' + clean(d.name) + '\nOrganisation: ' + clean(d.organisation) + '\nEmail: ' + email + '\nSites: ' + clean(d.sites));
    }
    return ok();
  } finally {
    lock.releaseLock();
  }
}

function ok() {
  return ContentService.createTextOutput('ok');
}
```

## 2. Put the site online with Cloudflare Pages (about 5 minutes)

1. Go to dash.cloudflare.com › **Workers & Pages › Create › Pages › Upload assets**.
2. Name the project `meetstoco` and drag in the **contents** of the site folder (`index.html` should be at the top level).
3. Click **Deploy**. You'll get a preview address like `meetstoco.pages.dev`. Check it, and try a form.
4. In the project, open **Custom domains › Set up a custom domain**, add `meetstoco.com`, then add `www.meetstoco.com` as well.
   - If the domain's DNS is already on Cloudflare, it sets up the records for you.
   - If not, Cloudflare shows the record to add at your domain registrar. HTTPS is switched on automatically.

To update the site later, open the project and choose **Create new deployment**, then upload the folder again.

## 3. Before you announce it

- Confirm that **hello@meetstoco.com** and **care@meetstoco.com** receive mail. Both are linked on the site.
- Read the **Privacy** page (`/privacy`). It's a short plain-English notice for the waitlist, not a full product privacy policy.
- Optional: add the site in Google Search Console and submit `https://meetstoco.com/sitemap.xml`.

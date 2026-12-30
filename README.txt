Hollywood Global Casting | Site export v20

The dist folder contains the complete editable site. No build is required.
For a local preview, open a terminal in the extracted folder and run
python -m http.server 8000 --directory dist
Then visit http://localhost:8000/ in a browser.

For static hosting, publish the contents of dist with index.html at the web root.
The .openai folder is original hosting metadata. Keep it outside the web root.
The original host's private access settings do not transfer to a new host.
External scripts including Supabase and Lucide require internet access.

Preview routes
apply.html
signin.html
confirmation.html
profile.html?preview=pending
profile.html?preview=approved
profile.html?preview=verified
boost.html

This export preserves the current preview. To connect live accounts, supply the Supabase URL and publishable key in dist/public-config.js. Never include a service-role key in browser code. The external database, storage, authentication settings, email redirects and backend functions are not included. Configure and test these separately before accepting applications. Review and verification administration, real profile-view tracking and payment processing are not implemented in this export.

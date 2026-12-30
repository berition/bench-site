# Berition Bench

A static front page for Berition Bench, a planned service for testing software on real machines. It uses plain HTML, CSS and JavaScript, with no build step.

## Preview locally

Run the following from the repository directory:

    python3 -m http.server 8000

Then open http://localhost:8000 in your browser. You can also open index.html directly.

## Configuration

CONTACT_EMAIL is at the top of script.js and sets the contact address shown on privacy.html. The page loads no analytics scripts.

## Sign-ups

The founding pilot sign-up form is completely disabled. To re-enable it later, restore the previous form and its scripts from commit 325d1ed (index.html, script.js and styles.css), merging them into the current files; set FORM_ACTION to the endpoint of a form service without analytics scripts, update the "Founding pilot opens soon" labels and links, and update privacy.html if data collection changes. Before restoring the form, publish the terms, add a required terms checkbox, and review the privacy notice.

## Launch notifications

The email-only "Notify me" form in the Pricing section sends an address to FormSubmit, which delivers it by email so that visitor can be told when Bench opens. The pilot itself remains closed. The action URL is the `action` attribute of the `#notify-form` element in `index.html`; update `privacy.html` as well if the form provider changes. After submitting, visitors see a confirmation at `#notified`.

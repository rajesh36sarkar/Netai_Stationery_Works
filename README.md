# Netai Stationery Works

Production website and administration panel for Netai Stationery Works Pvt. Ltd. Built for high-quality stationery catalog browsing, customer inquiries, and simple product management on standard Hostinger HTML/PHP hosting.

## Stack

| Area | Technology |
| --- | --- |
| Frontend | HTML, Tailwind CSS, vanilla JavaScript |
| Database | Firebase Cloud Firestore |
| Authentication | Firebase Authentication |
| Media | Cloudinary |
| Server helpers | PHP 8.1+ |
| Hosting | Hostinger HTML/PHP plan |

## Highlights

- Responsive public pages for Home, About, Services, Products, Contact, Terms, and Privacy.
- Product catalog with search, categories, grid/list views, variants, and image galleries.
- Firebase-protected admin dashboard for products, orders, messages, profile updates, and password changes.
- Cloudinary product-image compression, signed uploads, and cleanup of removed images.
- Firestore security rules that restrict administrative operations to the configured Firebase admin UID.
- Hostinger-ready `.htaccess` configuration for HTTPS, security headers, caching, and protected environment files.

## Architecture

```text
Browser
  |-- Static pages, shared partials, and responsive UI
  |-- Firebase Authentication and Firestore
  |-- Cloudinary image delivery
  |
Hostinger PHP
  |-- public-config.php: supplies public Firebase web configuration
  |-- cloudinary-sign.php: verifies the Firebase admin and signs image operations
  |-- send-contact-mail.php: optional contact email notification
  |
.env
  |-- Cloudinary server credentials and project configuration
```

## Project Structure

```text
admin/                 Admin login and dashboard
assets/
  css/                 Compiled styles and page-specific CSS
  images/              Local brand and page assets
  js/                  Firebase, admin, page, and shared scripts
  partials/            Shared header, footer, and floating controls
firestore/             Production Firestore Rules and sample product data
php/                   Hostinger PHP configuration and signing endpoints
.env.example           Environment variable template
.htaccess              Apache security, HTTPS, and caching configuration
README-DEPLOY.md       Detailed Hostinger deployment guide
```

## Local Setup

1. Create a local `.env` from `.env.example`.
2. Fill in the real Cloudinary API key and API secret. Keep this file private.
3. Serve the project through a local HTTP server; direct `file://` browsing will block module and partial requests.

```bash
npx serve .
```

The site does not require Node.js in production. Node is only useful for local previewing or rebuilding Tailwind CSS.

## Environment Variables

The PHP endpoints read environment variables from the host first, then from the project-root `.env` file.

```env
FIREBASE_API_KEY=
FIREBASE_AUTH_DOMAIN=
FIREBASE_PROJECT_ID=
FIREBASE_STORAGE_BUCKET=
FIREBASE_MESSAGING_SENDER_ID=
FIREBASE_APP_ID=
FIREBASE_ADMIN_UID=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

`CLOUDINARY_API_SECRET` must never be placed in browser JavaScript, committed to Git, or shared publicly. Firebase web configuration is public by design and is protected through Authentication, Firestore Rules, API-key restrictions, and App Check.

## Deploy To Hostinger

1. Select PHP 8.1+ and ensure OpenSSL and cURL are enabled.
2. Upload the site files, `.htaccess`, `php/`, and the real `.env` file to `public_html`.
3. Publish [firestore/firestore.rules](firestore/firestore.rules) from Firebase Console.
4. Add the production domain in Firebase Authentication's Authorized domains list.
5. Confirm `https://your-domain/.env` returns `403 Forbidden`.

See [README-DEPLOY.md](README-DEPLOY.md) for the complete deployment and security checklist.

## Security Notes

- Administrative Firestore access requires the configured Firebase UID.
- Cloudinary upload and deletion signatures require a verified Firebase admin token.
- Environment files and internal PHP helpers are blocked from direct HTTP access.
- HTTPS, secure response headers, and contact-mail request throttling are configured in `.htaccess` and PHP.

## License

Private project for Netai Stationery Works Pvt. Ltd.
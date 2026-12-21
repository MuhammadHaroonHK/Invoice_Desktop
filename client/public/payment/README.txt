Payment QR codes
================

Put your QR code images in this folder (client/public/payment) with these
exact file names:

  easypaisa-qr.png   -> shown when "Easypaisa" is selected
  jazzcash-qr.png    -> shown when "JazzCash" is selected

Notes:
- Only the file names matter, not where the image came from. Paste/rename
  your local image files here.
- Keep the images PNG (JPG/WebP also work, but then update the matching
  `imageSrc` path in:
  client/src/features/landing/components/plan-purchase-dialog.tsx).
- Use a square image (roughly 600x600 or larger) so it scans reliably.
- No build step is needed while the dev server is running; just replace the
  file and refresh the page.
- If an image is missing, the dialog shows a friendly "QR code is not
  available yet" message instead of a broken image.

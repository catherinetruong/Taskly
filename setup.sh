# Create setup.sh
cat > setup.sh << 'EOF'
#!/bin/bash

# Create public directory
mkdir -p public

# Create index.html
cat > public/index.html << 'HTML'
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="icon" href="%PUBLIC_URL%/favicon.ico" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta name="theme-color" content="#3b82f6" />
    <meta name="description" content="Taskly - Modern task management for productive teams" />
    <link rel="apple-touch-icon" href="%PUBLIC_URL%/logo192.png" />
    <link rel="manifest" href="%PUBLIC_URL%/manifest.json" />
    <title>Taskly - Modern Task Management</title>
  </head>
  <body>
    <noscript>You need to enable JavaScript to run this app.</noscript>
    <div id="root"></div>
  </body>
</html>
HTML

# Create manifest.json
cat > public/manifest.json << 'JSON'
{
  "short_name": "Taskly",
  "name": "Taskly - Modern Task Management",
  "icons": [
    {
      "src": "favicon.ico",
      "sizes": "64x64 32x32 24x24 16x16",
      "type": "image/x-icon"
    }
  ],
  "start_url": ".",
  "display": "standalone",
  "theme_color": "#3b82f6",
  "background_color": "#ffffff"
}
JSON

# Create robots.txt
echo "User-agent: *
Allow: /" > public/robots.txt

echo "Public folder setup complete!"
EOF

# Make executable and run
chmod +x setup.sh
./setup.sh
# GitHub Actions Setup Instructions

Due to GitHub security restrictions, workflow files cannot be pushed by the GitHub App. Please follow these steps to add the automated Docker build workflow:

## Option 1: Add via GitHub Web UI (Easiest)

1. Go to your repo: https://github.com/SiMPLEiTSYSTEM/fortnite-sprite-dex
2. Click "Add file" → "Create new file"
3. Name the file: `.github/workflows/docker-publish.yml`
4. Copy and paste the content below:

```yaml
name: Build and Push Docker Image to GHCR

on:
  push:
    branches: [ main ]
  workflow_dispatch:

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}

jobs:
  build-and-push:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Log in to GitHub Container Registry
        uses: docker/login-action@v3
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}

      - name: Extract metadata (tags, labels)
        id: meta
        uses: docker/metadata-action@v5
        with:
          images: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}
          tags: |
            type=raw,value=latest
            type=sha,prefix={{branch}}-

      - name: Build and push Docker image
        uses: docker/build-push-action@v5
        with:
          context: .
          push: true
          tags: ${{ steps.meta.outputs.tags }}
          labels: ${{ steps.meta.outputs.labels }}
```

5. Commit the file with message: "Add GitHub Actions workflow for Docker publishing"

## Option 2: Add via Git Command Line

If you have the repo cloned locally:

```bash
mkdir -p .github/workflows
cat > .github/workflows/docker-publish.yml << 'WORKFLOW'
# (paste the YAML content from Option 1 here)
WORKFLOW

git add .github/workflows/docker-publish.yml
git commit -m "Add GitHub Actions workflow for Docker publishing"
git push origin main
```

## What This Workflow Does

Once added, this workflow will **automatically**:
- ✅ Build your Docker image every time you push to `main`
- ✅ Push it to `ghcr.io/simplefitsystem/fortnite-sprite-dex:latest`
- ✅ Tag with commit SHA for versioning
- ✅ Make the image publicly accessible (you'll need to change package visibility - see below)

## Making the GHCR Package Public

After the first workflow run:

1. Go to https://github.com/SiMPLEiTSYSTEM?tab=packages
2. Click on your `fortnite-sprite-dex` package
3. Click "Package settings" (right sidebar)
4. Scroll down to "Danger Zone"
5. Click "Change visibility" → "Public"
6. Confirm the change

Now anyone can pull your image with:
```bash
docker compose -f docker-compose.ghcr.yml up -d
```

## Verify It Works

After pushing the workflow file, GitHub Actions will run automatically. Check:
- https://github.com/SiMPLEiTSYSTEM/fortnite-sprite-dex/actions

You should see a green checkmark ✅ when the build succeeds!

# Setup (GitHub + Vercel)
1. Upload everything in this folder to a GitHub repository (keep the folders).
2. vercel.com > Add New > Project > import the repository > Framework: Other > Deploy.
3. In the project: Storage > Create > Blob > access **Public** > connect it to this project.
4. Settings > Environment Variables: add ADMIN_PASSWORD (a long password of your own).
5. Deployments > Redeploy.

Site: https://your-project.vercel.app
Dashboard: https://your-project.vercel.app/admin.html

## Updating
Upload all files of this folder to the same repository again. Vercel redeploys on its own. Saved dashboard content stays.

## Preview on your computer
    npm install
    npm run dev
Site: http://localhost:3000 — Dashboard: /admin.html (password: admin).
Changes made here stay on your computer (.data folder); they are not sent to Vercel.

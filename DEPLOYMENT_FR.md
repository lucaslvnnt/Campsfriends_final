# Mise en ligne gratuite (France)

Ce guide met le site en ligne gratuitement avec Vercel (frontend), Render (backend) et MongoDB Atlas (base de donnees).

## 1. Mettre le projet sur GitHub
1. Cree un nouveau depot GitHub (prive ou public).
2. Pousse tout le dossier `CampsFriends_ final` dans ce depot.

## 2. Creer la base MongoDB Atlas (gratuit)
1. Va sur MongoDB Atlas et cree un cluster gratuit M0.
2. Dans "Network Access", autorise l'IP `0.0.0.0/0` (pour un MVP public).
3. Dans "Database Access", cree un utilisateur et note le mot de passe.
4. Recupere l'URL de connexion (format `mongodb+srv://...`).

## 3. Deployer le backend sur Render (gratuit)
1. Va sur Render et connecte ton GitHub.
2. Clique "New" -> "Web Service".
3. Choisis le depot, puis:
4. "Root Directory": `backend`
5. "Build Command": `npm install`
6. "Start Command": `npm start`
7. Region: choisis Europe (Frankfurt) si dispo.
8. Ajoute ces variables d'environnement:
9. `MONGODB_URI` = ton URL Atlas
10. `JWT_SECRET` = une phrase longue et secrete
11. `CLIENT_URL` = (tu mettras l'URL Vercel apres)
12. `ADMIN_EMAILS` = `campsfriend29@gmail.com`
13. Lance le deploy et note l'URL Render, ex: `https://camping-friends-api.onrender.com`

## 4. Deployer le frontend sur Vercel (gratuit)
1. Va sur Vercel et connecte ton GitHub.
2. "New Project" -> choisis ton repo.
3. "Root Directory": `frontend`
4. Ajoute ces variables d'environnement:
5. `NEXT_PUBLIC_API_URL` = `https://ton-backend-render.onrender.com/api`
6. `NEXT_PUBLIC_SOCKET_URL` = `https://ton-backend-render.onrender.com`
7. Deploy.
8. Note l'URL Vercel finale, ex: `https://campingfriends.vercel.app`

## 5. Finaliser la liaison
1. Retourne sur Render.
2. Mets `CLIENT_URL` = ton URL Vercel.
3. Redeploie le backend.

## 6. Test rapide
1. Ouvre l'URL Vercel.
2. Cree un compte.
3. Ouvre `/admin` avec `campsfriend29@gmail.com`.

## Notes importantes
- Le plan gratuit Render peut se mettre en veille. Le premier chargement peut etre lent.
- Les uploads (photos) sont stockes sur le disque du serveur Render. Avec un plan gratuit, ils peuvent etre perdus apres un redeploiement. Si tu veux du stockage durable, on pourra ajouter Cloudinary plus tard.

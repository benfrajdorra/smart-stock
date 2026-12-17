# SmartStock – Gestion intelligente de stock (Docker Compose, multi-tier)

## Fonctionnalités
- Gestion des **produits** et des **catégories**
- **Entrées et sorties** de stock avec historique (la sortie est refusée si le stock est insuffisant)
- **Alertes de stock faible** (quantité <= seuil du produit) + badge dans le menu
- **Dashboard** : nombre de produits, unités, valeur du stock, stock par catégorie, mouvements des 7 derniers jours

## Architecture
```
Navigateur ──:8080──▶ [frontend : React + Nginx] ──/api──▶ [backend : Node/Express] ──▶ [db : PostgreSQL]
                        frontend_net                 frontend_net + backend_net     backend_net + volume db_data
```

## Frontend React
- Application React (Vite) : `frontend/src/` avec un composant par page (Dashboard, Produits, Mouvements, Catégories).
- Le `frontend/Dockerfile` est un **multi-stage build** : l'étape `node` compile React (`npm run build`), puis l'image finale `nginx` ne contient que les fichiers statiques (image légère).
- Nginx sert l'application et redirige `/api` vers le backend, donc le navigateur n'a besoin que du port 8080.

## API REST
| Méthode | Route | Rôle |
|---|---|---|
| GET / POST | /api/categories | lister / créer |
| DELETE | /api/categories/:id | supprimer (refusé si des produits y sont liés) |
| GET / POST | /api/products | lister / créer |
| DELETE | /api/products/:id | supprimer |
| GET / POST | /api/movements | historique / entrée ou sortie de stock |
| GET | /api/alerts | produits en stock faible |
| GET | /api/stats | statistiques du dashboard |

## Lancement (VM Linux avec Docker + plugin Compose)
```bash
docker compose up -d --build
docker compose ps
```
Ouvrir http://IP_DE_LA_VM:8080

> Si vous aviez lancé une version précédente du projet, repartez d'une base vierge :
> `docker compose down -v && docker compose up -d --build`
> (le script `db/init.sql` ne s'exécute qu'à la création du volume).

## Commandes de démonstration
```bash
curl http://localhost:8080/api/stats
curl http://localhost:8080/api/alerts
curl -X POST http://localhost:8080/api/movements -H 'Content-Type: application/json' \
     -d '{"product_id":1,"type":"OUT","quantity":2,"note":"test"}'
docker compose logs -f backend
docker compose exec db psql -U appuser -d smartstockdb -c 'SELECT name, quantity, min_stock FROM products;'
docker network ls && docker volume ls
docker compose down      # arrêt : les données restent
docker compose up -d     # redémarrage : stock toujours là
docker compose down -v   # supprime aussi le volume (données perdues)
```

## Points clés à expliquer
- **Réseaux** : la base n'est que sur `backend_net`, le frontend ne peut pas l'atteindre directement.
- **Ports** : seul `8080` est publié ; l'API utilise `expose` (accès interne uniquement).
- **Volume** : `db_data` conserve le stock après `docker compose down`.
- **DNS interne** : les services se joignent par leur nom (`db`, `backend`).
- **healthcheck + depends_on** : l'API démarre quand PostgreSQL est prêt.
- **Transaction SQL** : une sortie de stock met à jour la quantité et l'historique en une seule opération (tout ou rien).
- **Secrets** : identifiants dans `.env` (non versionné).

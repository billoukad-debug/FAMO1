# PRD — FAMO (Audit + Exécution des correctifs)

## Problème d’origine (utilisateur)
L’utilisateur a demandé l’analyse complète d’un projet FAMO migré depuis Replit, puis l’exécution avec risque minimal: suppression produits non fonctionnelle, absence de sélection multiple/actions bulk, affichage prix uniquement au kilo malgré unités, impossibilité d’ajuster le stock après saisie, absence de facturation périodique (hebdo/15j/mensuel), absence d’historique commandes client.

## Décisions d’architecture
- Conserver l’architecture existante (monorepo React + API Express + Drizzle/PostgreSQL) sans refonte lourde.
- Ajouter les nouvelles capacités via endpoints ciblés (bulk/status/automate/stock) pour minimiser la casse.
- Garder compatibilité des champs existants (`pricePerKg`) et rendre l’UI orientée unité métier (kg/pièce/boîte/caisse).
- Introduire la gestion de stock via tables dédiées (`stock_levels`, `stock_movements`) plutôt qu’un changement risqué sur toutes les requêtes produit.

## Implémenté
- Correction bug suppression backend (retours prématurés) sur routes delete produits/clients.
- Bulk actions:
  - API: `POST /api/products/bulk-delete`, `POST /api/customers/bulk-delete`, `POST /api/orders/bulk-delete`, `POST /api/invoices/bulk-status`.
  - UI: sélection multiple + select all + barre d’actions sur Produits/Clients/Commandes/Factures.
- Prix par unité:
  - UI produits/commande/facture ajustée pour afficher prix avec unité réelle.
  - libellés i18n FR/EN/NL mis à jour.
- Stock modifiable:
  - API: `GET /api/products/:id/stock`, `POST /api/products/:id/stock-adjust`.
  - UI: dialogue d’ajustement stock sur fiche produit + historique des mouvements.
- Historique commandes client:
  - Bloc réel sur fiche client (liste, total, liens commande).
- Facturation périodique:
  - API: `POST /api/invoices/automate` (cycles selon `paymentTerms`: immédiat/hebdo/15j/mensuel).
  - UI: action “facturation automatique” dans la page factures.
- Fiabilité/QA:
  - Data-testid ajoutés sur nouveaux composants critiques + écran login.
  - Accessibilité dialog stock corrigée (`DialogDescription`).
  - Build/typecheck workspace validés.

## Backlog priorisé
### P0
- Générer et versionner des migrations SQL Drizzle (au lieu push direct) pour industrialiser les changements DB.
- Ajouter confirmations bulk plus détaillées (liste des IDs échoués + raisons localisées).

### P1
- Étendre les actions bulk aux écrans secondaires (ex: livraisons si nécessaire métier).
- Améliorer l’automatisation de facturation avec mode simulation/aperçu avant création.
- Ajout scanner barcode (capture + mapping produit) comme demandé en phase 2.

### P2
- Dashboard KPI stock/facturation périodique.
- Règles avancées de stock (seuils, alertes, ajustements par lot).

## Prochaines tâches recommandées
1. Ajouter migrations Drizzle versionnées et procédure rollback.
2. Ajouter écrans/flux barcode.
3. Ajouter filtres avancés historique client + export CSV/PDF.
# Tremplin pour Hostpoint | Prototype 2.0

Livrable indépendant avec code source complet. Utilisez une base de test dédiée et des données fictives. La connexion s’effectue par adresse e-mail et mot de passe local. Aucune intégration à Microsoft ni envoi de courriels. Aucune dépendance à ChatGPT.

## Déploiement initial

1. Créez un nouveau site de test dans le Control Panel Hostpoint. Réservez un répertoire distinct, par exemple `www/tremplin`. Faites pointer le **document root** uniquement sur `www/tremplin/public`. Aucun autre site ne doit exposer le répertoire parent. Sélectionnez PHP 8.4 et activez HTTPS. Vérifiez que PHP peut lire le dossier frère `app`. Si le plan limite cet accès, demandez à Hostpoint de l’autoriser. Ne déplacez pas les secrets vers le répertoire public.
2. Créez une base MariaDB vide et un compte de base spécifique. Conservez le nom de serveur fourni par le panel, le port (généralement 3306), le nom complet de la base, le nom d’utilisateur de la base et son mot de passe. Donnez les droits de lecture, ajout, modification, suppression, création de tables et références sur cette base uniquement. Les six tables `tr_*` utilisent InnoDB et utf8mb4. N’ouvrez aucun accès MySQL externe.
3. Dupliquez `app/config.example.php` en `app/config.php` sur votre Mac. Remplacez les paramètres entre apostrophes. Échappez chaque apostrophe par `\'` et chaque barre oblique inverse par `\\` dans les valeurs PHP. Pour `setup`, générez une clé unique en exécutant `openssl rand -hex 32` dans Terminal. Conservez-la temporairement hors du dépôt. Ne transmettez jamais les secrets dans une conversation.
4. Activez SSH pour le compte principal Hostpoint. Connectez votre logiciel SFTP au serveur affiché par Hostpoint, port 22. Transférez uniquement les deux dossiers `app` et `public` avec leur contenu vers `www/tremplin/`. Vérifiez que `app/config.php` est lisible par PHP et protégé des autres utilisateurs. N’envoyez ni `.git`, ni les tests, ni les sauvegardes. Ne remplacez jamais les fichiers d’un site existant.
5. Ouvrez le sous-domaine en HTTPS. Saisissez la clé, votre nom, l’adresse d’administration et un mot de passe distinct. Les tables et la classe T1 sont créées automatiquement. Une fois connecté, mettez `'setup' => '',` dans le fichier privé et retransférez-le. L’initialisation est aussi bloquée par un indicateur en base.
6. Vérifiez que l’adresse `/app/schema.sql` renvoie une erreur 403 ou 404 et que le fichier de configuration est en dehors de toute racine web. Désactivez le droit CREATE après installation si le panel le permet. Un serveur Apache ou équivalent doit servir index.php et traiter les scripts PHP, sans en afficher le code.
7. Dans la classe T1 vide, cliquez sur **Créer les 6 profils fictifs**, ou conservez-la vide pour y importer une sauvegarde V1. Une classe de test peut être réservée à la démonstration. Les identifiants des profils fictifs finissent par .example et ne servent pas à envoyer du courrier.

## Prérequis techniques

- PHP 8.4 avec PDO MySQL, sessions, JSON, Fileinfo et HTTPS. Pour le format XLSX, extensions DOM et ZipArchive. Si elles manquent, utiliser le format CSV UTF-8.
- Limite PHP recommandée pour un fichier de 2 Mio, `upload_max_filesize` d’au moins 3M et `post_max_size` d’au moins 8M. Pour MariaDB, prévoir `max_allowed_packet` supérieur à 3 Mio. Les PDF sont enregistrés dans la base. Surveillez sa taille.
- L’API traite uniquement les données de la classe sélectionnée. En cas de conflit de révision, recopiez la saisie non enregistrée dans un emplacement autorisé, fermez la fiche, actualisez et réappliquez la modification.
- Une session expire après 30 minutes d’inactivité ou 8 heures au total. Le serveur peut appliquer un délai plus court. Après plusieurs erreurs de connexion, attendre 15 minutes.
- Pour une sauvegarde complète, exporter les tables de la base avec leurs données et les champs binaires via phpMyAdmin. Conserver séparément la configuration et le code. Tester la restauration sur une base distincte. Les CSV de l’interface ne comprennent ni les comptes, ni les journaux, ni les PDF.
- Cette livraison est un prototype. Elle ne comprend ni antivirus, ni validation institutionnelle, ni audit de sécurité indépendant, ni récupération automatique du compte administrateur. Conserver ses accès dans un gestionnaire de mots de passe. La suppression d’un élève supprime aussi ses dossiers et pièces jointes. L’administrateur peut suspendre un accès sans supprimer les données.

## Versionner depuis le Mac

Git est facultatif et reste indépendant du transfert SFTP. Depuis le dossier décompressé et avant de créer la configuration privée, vous pouvez enregistrer la première révision.

```sh
git init -b main
git add .gitignore README.md public app docs tests
git status
git diff --cached --stat
git commit -m "Tremplin Hostpoint 2.0"
```

Contrôlez la liste avant le commit. Le fichier `app/config.php` doit être absent. Ne versionnez jamais de vrais exports de classe ou des documents d’élèves. Pour synchroniser le code, créez un dépôt privé vide et ajoutez son adresse comme dépôt distant. Le serveur web n’a pas besoin de Git. Conservez toujours `app/config.php` sur le serveur lors des mises à jour.

## Références Hostpoint

- [Répertoire racine du site](https://support.hostpoint.ch/fr/produits/hebergement/premiers-pas/ou-trouver-le-document-root-de-mon-site)
- [Réglage de la version PHP](https://support.hostpoint.ch/fr/produits/nouvelles/informations-sur-le-changement-php/changement-de-version-de-php)
- [Connexion à la base](https://support.hostpoint.ch/fr/produits/hebergement/questions-frequentes-sur-hebergement/comment-puis-je-me-connecter-a-ma-base-de-donnees)
- [Connexion SFTP](https://www.support.hostpoint.ch/fr/produits/hebergement/premiers-pas/comment-me-connecter-a-mon-serveur-par-ftp-sftp)
- [FreeSSL](https://support.hostpoint.ch/fr/produits/ssl/freessl/comment-puis-je-obtenir-un-certificat-freessl-gratuit)


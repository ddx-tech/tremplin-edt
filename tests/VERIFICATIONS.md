# Contrôles de la version 2.0

Essais locaux réalisés sur une base temporaire dédiée avec PHP 8.4.28, MariaDB 11.8.9 et le pilote PDO MySQL. La suite HTTP vérifie 65 réponses attendues, y compris les refus d’accès et les données invalides. Le nombre de réponses ne représente pas 65 fonctionnalités distinctes.

Les scénarios ont inclus l’initialisation, le refus d’une clé incorrecte, la fermeture de l’installation, la connexion, les sessions, le changement obligatoire du mot de passe, la déconnexion, l’attribution d’une classe, les autorisations par dossier, la reprise V1, les imports CSV et XLSX, le refus des doublons, la modification simultanée d’une fiche, le journal, le rejet d’une date incohérente, l’ajout, le téléchargement et le retrait de PDF, la suspension et la suppression de profils.

Un test d’interface automatisé en DOM simulé avec deux sessions HTTP a également vérifié la création d’un accès élève, le changement du mot de passe, le suivi et la lecture par le responsable après actualisation. Cela ne constitue ni une validation tous navigateurs, ni un test sur le compte Hostpoint, ni un audit de sécurité. Les tests serveur utilisent une base éphémère et ne sont pas fournis comme scripts à exécuter sur les données de l’école.

## Tests reproductibles

Les contrôles du modèle JavaScript sont disponibles à la racine du projet avec Node.js 24 et la commande `node tests/model.cjs`. Node.js n’est pas nécessaire sur Hostpoint.

Sur le site de test, utiliser des données fictives et suivre la page 3 du guide. Ajouter ensuite une seconde classe et un autre enseignant. Vérifier que les deux enseignants voient uniquement leur classe, qu’un élève ne voit pas les dossiers d’un autre et qu’un accès suspendu est refusé après actualisation. Vérifier les limites de taille en déposant un fichier PDF de test. Enregistrer une fiche depuis une fenêtre, puis tenter de mettre à jour l’ancienne version depuis une seconde fenêtre. Le conflit doit être signalé.

Avant une mise en service institutionnelle, évaluer la gestion des accès, la conservation des données, les sauvegardes, l’analyse des fichiers et l’authentification selon les règles de l’établissement.

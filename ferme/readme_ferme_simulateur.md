# 🚜 Ferme Simulateur

**Ferme Simulateur** est un jeu de gestion agricole et d'élevage en temps réel jouable directement dans le navigateur. Développez votre exploitation, gérez vos cultures, transformez vos récoltes et élevez cinq espèces d'animaux pour maximiser vos revenus au marché !

---

## ✨ Fonctionnalités principales

### 🌱 Cultures & Ressources végétales
* **20 parcelles cultivables** à débloquer progressivement avec 16 variétés : *Orge, Maïs, Blé, Colza, Tournesol, Carotte, Betterave, Pomme de terre, Radis, Tomate, Salade, Courgette, Choux, Avoine, Pissenlit et Trèfle*.
* **20 parcelles de foin** dédiées avec repousse automatique et fauche groupée.
* **Silo à Maïs (20 000 L)** : stockez votre maïs brut et lancez la fermentation sous bâche pour produire de l'**ensilage** (+25 % de vitesse sur les bovins).
* **Base énergétique polyvalente** : utilisez l'orge récoltée pour accélérer la ponte et la croissance de l'ensemble de vos élevages.

### 🛢️ Huilerie & Rations composées
* **Pressage d'oléagineux** : transformez votre **Colza** et votre **Tournesol** en huiles revendables à prix fort.
* **Valorisation des sous-produits** : le pressage du colza génère du **tourteau de colza**, un complément protéiné qui booste les volailles, les bovins et les porcs.
* **Mélange Légumes-Racines** : combinez carottes, betteraves et pommes de terre pour préparer des rations nutritives à la porcherie.

### 🐾 Élevages, Reproduction & Ateliers de transformation
Cinq pôles d'élevage complets avec **bâtiments évolutifs sur 4 paliers** (débloqués dès que le bâtiment atteint 85 % de sa capacité) :
1. **🐔 Poulailler** : Poules rousses et coqs fermiers, ramassage des œufs, couveuse d'éclosion et **Atelier Poules** (poulet entier, blancs/filets, cuisses & pilons, ailes, abats).
2. **🦆 Enclos Canards** : Canes et canards mâles, couveuse dédiée et **Atelier Canards** (canard gras/maigre, magrets, aiguillettes, cuisses, gésiers, cœurs).
3. **🪿 Enclos Oies** : Oies fermières et jars, alimentation enrichie aux **sacs de graminés (25 kg)**, couveuse et **Atelier Oies** (oie entière, magrets d'oie, cuisses, aiguillettes, foie & gésiers).
4. **🐄 Étable & Laiterie** : Veaux, taurillons, vaches laitières et bœufs charolais. Traite du lait, transformation en **fromage fermier, beurre baratté et crème fraîche**, et **Atelier Bovin** (steak haché, entrecôte, faux-filet, rôti, bourguignon, pot-au-feu).
5. **🐷 Porcherie & Charcuterie** : Porcelets, truies et verrats, reproduction gratuite, engraissement et **Atelier Porcin** (côtelettes, échine, travers, jambon, rôti, saucisses, rillettes, pâté de campagne).

### 🏪 Grange, Marché & Suivi financier
* **Circuit court intégré** : vos découpes terminées dans les ateliers partent directement sur l'étal du marché prêtes à être encaissées en un clic (*Tout vendre*).
* **Comptabilité journalière** : suivi en temps réel des recettes, des dépenses, du bilan net et historique des opérations du jour.
* **Sauvegarde automatique** : progression conservée automatiquement dans le navigateur (`localStorage`) avec contrôle de la vitesse du jeu (`×1`, `×2`, `×4`).

---

## 🚀 Lancer le jeu

Aucune installation ni dépendance serveur n'est requise :

1. **Téléchargez ou clonez** ce dépôt :
   ```bash
   git clone https://github.com/votre-utilisateur/ferme-simulateur.git
   ```
2. Ouvrez simplement le fichier **`index.html`** dans votre navigateur web préféré (Chrome, Firefox, Edge, Safari).

*(Le jeu est également compatible avec un déploiement direct sur **GitHub Pages**).*

---

## 🛠️ Structure du projet

```text
ferme-simulateur/
├── index.html   # Interface utilisateur, mise en page et sections interactives
├── app.js       # Moteur de simulation en temps réel, économie, élevages et sauvegarde
└── README.md    # Documentation du projet
```

---

## 💡 Conseils pour bien démarrer

* Semez rapidement de l'**Orge** et du **Colza** : l'orge accélère tous vos animaux et le colza pressé à l'huilerie rapporte à la fois de l'huile et du tourteau.
* Gardez toujours un **mâle adulte** dans chaque enclos (Coq, Canard mâle, Jars, Bœuf charolais, Verrat) pour profiter de la **reproduction gratuite**.
* Surveillez le seuil de **85 % de remplissage** de vos bâtiments pour débloquer les chantiers d'agrandissement et augmenter votre cheptel.
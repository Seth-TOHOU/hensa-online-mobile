const express = require('express');
const router = express.Router();
const db = require('../db'); // Ton instance ou pool de connexion MySQL
const jwt = require('jsonwebtoken'); 

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: "Token manquant" });

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: "Session expirée" });
    req.user = user;
    next();
  });
};


// GET /api/notes
// Récupère les notes de l'étudiant connecté
router.get('/', authenticateToken, async (req, res) => {
  // On récupère l'ID de l'étudiant à partir du token JWT décodé par le middleware
  const etudiantId = req.user.id; 

  // Requête SQL jointe pour récupérer le nom de la matière et ses crédits ECTS
  const query = `
    SELECT 
      n.id,
      m.nom AS matiere,
      m.coefficient AS credits,
      n.cc,
      n.ef AS examen
    FROM note n
    INNER JOIN matiere m ON n.matiere_id = m.id
    WHERE n.etudiant_id = ?
    ORDER BY n.created_at DESC
  `;

  try {
    // Utilise la méthode de ton choix selon ton package (mysql2, promise-mysql, etc.)
    // Exemple ici avec une approche standard sous forme de Promesse / async-await
    const [rows] = await db.query(query, [etudiantId]);

    // Formatage des données pour coller à 100% avec l'interface du Front-End
    const formatNotes = rows.map(row => {
      const cc = row.cc !== null ? parseFloat(row.cc) : null;
      const examen = row.examen !== null ? parseFloat(row.examen) : null;
      
      let moyenne = 0;
      let statut = 'EN_COURS';

      // Si l'examen final et le CC sont tous les deux saisis
      if (cc !== null && examen !== null) {
        moyenne = (cc + examen) / 2; // Formule de calcul modifiable ici
        statut = moyenne >= 10 ? 'VALIDE' : 'ECHEC';
      } 
      // Si l'examen n'est pas encore passé ou corrigé
      else {
        moyenne = 0;
        statut = 'EN_COURS';
      }

      return {
        id: row.id,
        matiere: row.matiere,
        cc: cc !== null ? cc : -1,         // Le front affichera '—' si négatif ou absent
        examen: examen !== null ? examen : -1,
        moyenne: moyenne,
        credits: row.credits || 0,
        statut: statut
      };
    });

    return res.status(200).json(formatNotes);

  } catch (error) {
    console.error('Erreur lors de la récupération des notes:', error);
    return res.status(500).json({ message: 'Erreur interne du serveur' });
  }
});

module.exports = router;
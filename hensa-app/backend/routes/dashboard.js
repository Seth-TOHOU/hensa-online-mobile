// routes/dashboard.js
const express = require("express");
const router = express.Router();
const db = require("../db");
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



/**
 * GET /api/dashboard/stats
 * Retourne toutes les statistiques nécessaires pour le DashboardAdmin
 */
router.get("/stats", async (req, res) => {
  try {
    // ── 1. Compteurs principaux ──────────────────────────────────────
    const [[{ nb_etudiants }]] = await db.query(
      "SELECT COUNT(*) AS nb_etudiants FROM utilisateur WHERE role = 'ETUDIANT'"
    );
    const [[{ nb_enseignants }]] = await db.query(
      "SELECT COUNT(*) AS nb_enseignants FROM utilisateur WHERE role = 'ENSEIGNANT'"
    );
    const [[{ nb_filieres }]] = await db.query(
      "SELECT COUNT(*) AS nb_filieres FROM filiere"
    );
    const [[{ nb_cours }]] = await db.query(
      "SELECT COUNT(*) AS nb_cours FROM cours"
    );

    // ── 2. Répartition des étudiants par filière ────────────────────
    const [filieres] = await db.query(`
      SELECT
        f.nom   AS name,
        COUNT(e.id) AS value
      FROM filiere f
      LEFT JOIN classe   c ON c.filiere_id = f.id
      LEFT JOIN etudiant e ON e.classe_id  = c.id
      GROUP BY f.id, f.nom
      ORDER BY value DESC
    `);

    // ── 3. Évolution des inscriptions (6 derniers mois) ─────────────
    // Regroupe par mois les créations de comptes étudiants
    const [inscriptions] = await db.query(`
      SELECT
        DATE_FORMAT(u.created_at, '%b') AS mois,
        DATE_FORMAT(u.created_at, '%Y-%m') AS mois_key,
        COUNT(*) AS value
      FROM utilisateur u
      WHERE u.role = 'ETUDIANT'
        AND u.created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY mois_key, mois
      ORDER BY mois_key ASC
    `);

    // ── 4. Taux de réussite & moyenne générale ───────────────────────
    // (Si vous avez une table 'note', sinon null est renvoyé)
    let moyGenerale = null;
    let tauxReussite = null;
    try {
      const [[noteStats]] = await db.query(`
        SELECT
          ROUND(AVG(valeur), 1)                                          AS moy_generale,
          ROUND(SUM(valeur >= 10) / COUNT(*) * 100, 1)                   AS taux_reussite
        FROM note
      `);
      moyGenerale  = noteStats.moy_generale;
      tauxReussite = noteStats.taux_reussite;
    } catch (_) {
      // Table 'note' absente ou vide → on laisse null
    }

    res.json({
      etudiants:    nb_etudiants,
      enseignants:  nb_enseignants,
      filieres:     nb_filieres,
      cours:        nb_cours,
      moyGenerale,
      tauxReussite,
      filieres_repartition: filieres,
      inscriptions_evolution: inscriptions,
    });

  } catch (err) {
    console.error("Erreur GET /dashboard/stats:", err);
    res.status(500).json({ error: err.message });
  }
});

router.get('/performance', authenticateToken ,async (req, res) => {
  const etudiantId = req.user.id;

  try {
    // 1. Calcul de la moyenne par semestre (Évolution)
    const [evolutionRows] = await db.query(`
      SELECT 
        n.semestre_id,
        AVG((IFNULL(n.cc, 0) + IFNULL(n.ef, 0)) / 2) as moyenne
      FROM note n
      WHERE n.etudiant_id = ?
      GROUP BY n.semestre_id
      ORDER BY n.semestre_id ASC
    `, [etudiantId]);

    const evolution = evolutionRows.map(row => ({
      semestre: `S${row.semestre_id}`,
      moyenne: Math.round(parseFloat(row.moyenne) * 10) / 10
    }));

    // 2. Calcul du niveau par matière (Compétences)
    // On transforme une moyenne sur 20 en pourcentage (Ex: 14/20 -> 70%)
    const [competenceRows] = await db.query(`
      SELECT 
        m.nom AS label,
        AVG((IFNULL(n.cc, 0) + IFNULL(n.ef, 0)) / 2) * 5 as score
      FROM note n
      INNER JOIN matiere m ON n.matiere_id = m.id
      WHERE n.etudiant_id = ?
      GROUP BY m.id
      LIMIT 6
    `, [etudiantId]);

    // Palette de couleurs pour les barres de compétences
    const colors = ['#1A73E8', '#7C3AED', '#D97706', '#059669', '#DC2626', '#0891B2'];
    
    const competences = competenceRows.map((row, index) => ({
      label: row.label,
      score: Math.min(100, Math.max(0, Math.round(parseFloat(row.score)))),
      color: colors[index % colors.length]
    }));

    // 3. Envoi de la réponse globale
    return res.status(200).json({
      evolution: evolution.length > 0 ? evolution : [{ semestre: 'S1', moyenne: 0 }],
      competences: competences,
      classement: "3ème" // À dynamiser plus tard selon ta logique globale
    });

  } catch (error) {
    console.error('Erreur performance dashboard:', error);
    return res.status(500).json({ message: 'Erreur interne du serveur' });
  }
});

module.exports = router;
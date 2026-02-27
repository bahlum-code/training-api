const searchService = require("../services/search");

class SearchController {
  search = async (req, res) => {
    try {
      const { q } = req.params;

      if (!q || q.trim() === "") {
        return res.status(400).json({ message: "El parámetro de búsqueda es requerido" });
      }

      const results = await searchService.searchDoctors(q);
      res.status(200).json({
        total: results.length,
        data: results
      });
    } catch (error) {
      res.status(500).json({ message: error.message });
    }
  };
}

module.exports = new SearchController();
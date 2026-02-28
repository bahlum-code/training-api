const searchService = require("../services/search");

class SearchController {
  search = async (req, res) => {
    try {
      const { q } = req.params;

      // Validate that query parameter is not empty
      if (!q || q.trim() === "") {
        return res.status(400).json({ message: "Query parameter 'q' is required" });
      }

      const result = await searchService.searchDoctors(q);
      res.status(200).json(result);
    } catch (error) {
      console.error("Error in search:", error);
      res.status(500).json({ message: error.message });
    }
  };
}

module.exports = new SearchController();

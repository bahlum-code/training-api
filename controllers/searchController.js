const searchService = require("../services/search");

class SearchController {
    search = async (req, res) => {
        try {
            const results = await searchService.searchDoctors(req.params.q);
            res.status(200).json(results);
        } catch (error) {
            res.status(500).json({ message: error.message });
        }
    };
}

module.exports = new SearchController();

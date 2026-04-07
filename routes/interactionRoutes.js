const express = require('express');
const interactionController = require('../controllers/interactionController');

const router = express.Router();

router.get('/', interactionController.list);
router.get('/:id', interactionController.getOne);
router.post('/', interactionController.create);
router.put('/:id', interactionController.update);
router.delete('/:id', interactionController.remove);

module.exports = router;

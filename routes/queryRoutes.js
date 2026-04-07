const express = require('express');
const q = require('../controllers/queryController');

const router = express.Router();

router.get('/contacts-by-user/:userId', q.contactsByUser);
router.get('/by-group-name', q.contactsByGroupName);
router.get('/by-exact-name', q.contactsByExactName);
router.get('/favorites', q.favoriteContacts);
router.get('/sorted-by-name-asc', q.contactsSortedByNameAsc);
router.get('/by-company', q.contactsByCompany);
router.get('/hanoi-work-group', q.contactsHanoiWork);
router.get('/with-group-name', q.contactsWithGroupName);
router.get('/stats-by-city', q.statsByCity);
router.get('/top-groups', q.topGroupsByContacts);
router.get('/duplicate-phones', q.duplicatePhones);
router.get('/no-interaction', q.contactsWithoutInteraction);
router.get('/avg-interactions', q.avgInteractionsPerContact);
router.get('/created-by-month', q.contactsCreatedByMonth);

module.exports = router;

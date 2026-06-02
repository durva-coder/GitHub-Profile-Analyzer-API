'use strict';

const express = require('express');
const router  = express.Router();
const {
  analyzeProfile,
  getAllProfiles,
  getProfile,
  deleteProfile,
} = require('../controllers/profileController');

/**
 * @route   POST /api/profiles/analyze/:username
 * @desc    Fetch a GitHub user's profile + repos, compute insights, upsert to DB
 * @access  Public
 */
router.post('/analyze/:username', analyzeProfile);

/**
 * @route   GET /api/profiles
 * @desc    List all stored analyzed profiles (paginated, sortable)
 * @query   page, limit, sort (followers|public_repos|total_stars|analyzed_at|engagement_score), order (asc|desc)
 * @access  Public
 */
router.get('/', getAllProfiles);

/**
 * @route   GET /api/profiles/:username
 * @desc    Get full stored data + insights for a single profile
 * @access  Public
 */
router.get('/:username', getProfile);

/**
 * @route   DELETE /api/profiles/:username
 * @desc    Remove a profile and all its insights from the DB
 * @access  Public
 */
router.delete('/:username', deleteProfile);

module.exports = router;

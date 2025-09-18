
const express = require('express');
const router = express.Router();
const auth = require('../middleware/authMiddleware');
const db = require('../db');

// @route   GET api/chat/conversations
// @desc    Get all conversations for the supplier
// @access  Private
router.get('/conversations', auth, async (req, res) => {
  try {
    // This query is complex. It gets the latest message for each conversation.
    const conversations = await db.query(
      `WITH latest_messages AS (
        SELECT
          LEAST(sender_id, receiver_id) as user1,
          GREATEST(sender_id, receiver_id) as user2,
          MAX(id) as last_message_id
        FROM chat_messages
        WHERE sender_id = $1 OR receiver_id = $1
        GROUP BY user1, user2
      )
      SELECT
        CASE
          WHEN lm.user1 = $1 THEN u2.email
          ELSE u1.email
        END as other_user_email,
        CASE
          WHEN lm.user1 = $1 THEN u2.id
          ELSE u1.id
        END as other_user_id,
        cm.message as last_message,
        cm.created_at
      FROM latest_messages lm
      JOIN chat_messages cm ON lm.last_message_id = cm.id
      JOIN users u1 ON lm.user1 = u1.id
      JOIN users u2 ON lm.user2 = u2.id
      ORDER BY cm.created_at DESC`,
      [req.user.id]
    );

    res.json(conversations.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET api/chat/:userId
// @desc    Get chat history with a specific user
// @access  Private
router.get('/:userId', auth, async (req, res) => {
  try {
    const messages = await db.query(
      'SELECT * FROM chat_messages WHERE (sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1) ORDER BY created_at ASC',
      [req.user.id, req.params.userId]
    );
    res.json(messages.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST api/chat/:userId
// @desc    Send a new message
// @access  Private
router.post('/:userId', auth, async (req, res) => {
  const { message } = req.body;

  try {
    const newMessage = await db.query(
      'INSERT INTO chat_messages (sender_id, receiver_id, message) VALUES ($1, $2, $3) RETURNING *',
      [req.user.id, req.params.userId, message]
    );

    res.json(newMessage.rows[0]);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;

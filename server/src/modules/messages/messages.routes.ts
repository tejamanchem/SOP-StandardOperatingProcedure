import { Router } from 'express';
import {
  listContacts,
  getUnreadMessageCount,
  getThread,
  sendMessage,
  deleteMessage,
  startCall,
  getIncomingCall,
  getCallStatus,
  answerCall,
  addIceCandidate,
  endCall,
} from './messages.controller.js';
import { authenticate } from '../../middleware/auth.js';

const router = Router();
router.use(authenticate);

// Direct messaging (all authenticated employees)
router.get('/contacts', listContacts);
router.get('/unread-count', getUnreadMessageCount);
router.get('/thread/:peerId', getThread);
router.post('/thread/:peerId', sendMessage);
router.delete('/:messageId', deleteMessage);

// Free WebRTC voice call signaling
router.post('/calls/start', startCall);
router.get('/calls/incoming', getIncomingCall);
router.get('/calls/:callId', getCallStatus);
router.post('/calls/:callId/answer', answerCall);
router.post('/calls/:callId/candidate', addIceCandidate);
router.post('/calls/:callId/end', endCall);

export default router;

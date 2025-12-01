const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Leave = require('../models/LeaveRequest');
// employee stats
router.get('/employee', auth, async (req,res)=>{
  const total = await Leave.countDocuments({userId: req.user._id});
  const pending = await Leave.countDocuments({userId: req.user._id, status:'pending'});
  const approved = await Leave.countDocuments({userId: req.user._id, status:'approved'});
  res.json({total, pending, approved, leaveBalance: req.user.leaveBalance});
});
// manager stats
router.get('/manager', auth, async (req,res)=>{
  if(req.user.role !== 'manager') return res.status(403).json({msg:'Only manager'});
  const total = await Leave.countDocuments();
  const pending = await Leave.countDocuments({status:'pending'});
  const approved = await Leave.countDocuments({status:'approved'});
  res.json({total, pending, approved});
});
module.exports = router;

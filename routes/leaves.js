const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Leave = require('../models/LeaveRequest');
const User = require('../models/User');
// Employee - apply leave
router.post('/', auth, async (req,res)=>{
  try{
    const {leaveType,startDate,endDate,reason} = req.body;
    const s = new Date(startDate);
    const e = new Date(endDate);
    const diff = Math.round((e - s)/(1000*60*60*24)) + 1;
    if(diff <= 0) return res.status(400).json({msg:'Invalid dates'});
    // check balance
    const balanceField = leaveType === 'sick' ? 'sickLeave' : leaveType === 'casual' ? 'casualLeave' : 'vacation';
    if(req.user.leaveBalance[balanceField] < diff) return res.status(400).json({msg:'Insufficient leave balance'});
    const leave = new Leave({
      userId: req.user._id,
      leaveType, startDate: s, endDate: e, totalDays: diff, reason
    });
    await leave.save();
    res.json(leave);
  }catch(e){ res.status(500).json({msg:e.message}); }
});
// My requests
router.get('/my-requests', auth, async (req,res)=>{
  const leaves = await Leave.find({userId: req.user._id}).sort({createdAt:-1});
  res.json(leaves);
});
// Cancel (delete) pending
router.delete('/:id', auth, async (req,res)=>{
  const leave = await Leave.findById(req.params.id);
  if(!leave) return res.status(404).json({msg:'Not found'});
  if(String(leave.userId) !== String(req.user._id)) return res.status(403).json({msg:'Forbidden'});
  if(leave.status !== 'pending') return res.status(400).json({msg:'Only pending can be cancelled'});
  await leave.remove();
  res.json({msg:'Deleted'});
});
// balance
router.get('/balance', auth, async (req,res)=>{
  res.json(req.user.leaveBalance);
});
// Manager - all requests
router.get('/all', auth, async (req,res)=>{
  if(req.user.role !== 'manager') return res.status(403).json({msg:'Only manager'});
  const all = await Leave.find().populate('userId','name email').sort({createdAt:-1});
  res.json(all);
});
router.get('/pending', auth, async (req,res)=>{
  if(req.user.role !== 'manager') return res.status(403).json({msg:'Only manager'});
  const all = await Leave.find({status:'pending'}).populate('userId','name email').sort({createdAt:-1});
  res.json(all);
});
// approve
router.put('/:id/approve', auth, async (req,res)=>{
  if(req.user.role !== 'manager') return res.status(403).json({msg:'Only manager'});
  const leave = await Leave.findById(req.params.id);
  if(!leave) return res.status(404).json({msg:'Not found'});
  if(leave.status !== 'pending') return res.status(400).json({msg:'Already processed'});
  // reduce user balance
  const user = await User.findById(leave.userId);
  const field = leave.leaveType === 'sick' ? 'sickLeave' : leave.leaveType === 'casual' ? 'casualLeave' : 'vacation';
  user.leaveBalance[field] -= leave.totalDays;
  if(user.leaveBalance[field] < 0) user.leaveBalance[field] = 0;
  await user.save();
  leave.status = 'approved';
  if(req.body.managerComment) leave.managerComment = req.body.managerComment;
  await leave.save();
  res.json(leave);
});
// reject
router.put('/:id/reject', auth, async (req,res)=>{
  if(req.user.role !== 'manager') return res.status(403).json({msg:'Only manager'});
  const leave = await Leave.findById(req.params.id);
  if(!leave) return res.status(404).json({msg:'Not found'});
  if(leave.status !== 'pending') return res.status(400).json({msg:'Already processed'});
  leave.status = 'rejected';
  if(req.body.managerComment) leave.managerComment = req.body.managerComment;
  await leave.save();
  res.json(leave);
});
module.exports = router;

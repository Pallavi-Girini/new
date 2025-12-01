// seedIds.js - run once to create 20 employee IDs and 3 manager IDs (if not present)
const mongoose = require('mongoose');
const IdPool = require('./models/IdPool');
require('dotenv').config();

const EMP_COUNT = 20;
const MGR_COUNT = 3;

function makeEmpId(i){ return 'EMP' + String(i).padStart(3,'0'); } // EMP001...
function makeMgrId(i){ return 'MGR' + String(i).padStart(2,'0'); } // MGR01...

async function run(){
  await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/leave_management');
  // insert employees
  for(let i=1;i<=EMP_COUNT;i++){
    const id = makeEmpId(i);
    const exists = await IdPool.findOne({ id });
    if(!exists){
      await IdPool.create({ id, type:'employee' });
      console.log('Inserted', id);
    }
  }
  // insert managers
  for(let i=1;i<=MGR_COUNT;i++){
    const id = makeMgrId(i);
    const exists = await IdPool.findOne({ id });
    if(!exists){
      await IdPool.create({ id, type:'manager' });
      console.log('Inserted', id);
    }
  }
  console.log('Seeding done');
  process.exit(0);
}

run().catch(e=>{ console.error(e); process.exit(1); });

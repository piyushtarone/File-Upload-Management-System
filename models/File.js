// // // models/File.js
// const mongoose = require('mongoose');

// // const fileSchema = new mongoose.Schema({
// //   originalName: { type: String, required: true },
// //   storedName: { type: String, required: true },
// //   mimeType: String,
// //   size: Number,
// //   path: String, // relative URL path like /uploads/xxxxx
// //   uploadDate: { type: Date, default: Date.now }
// // });

// // module.exports = mongoose.model('File', fileSchema);


// // models/File.js (change originalName -> name object)
// const fileSchema = new mongoose.Schema({
//   name: {
//     original: { type: String, required: true },
//     display: String
//   },
//   storedName: { type: String, required: true },
//   mimeType: String,
//   size: Number,
//   path: String,
//   uploadDate: { type: Date, default: Date.now }
// });



// models/File.js
const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  name: {
    original: { type: String, required: true },
    display: { type: String }
  },
  storedName: { type: String, required: true },
  mimeType: { type: String },
  size: { type: Number },
  path: { type: String },
  uploadDate: { type: Date, default: Date.now }
});

// Export the model named 'File' (this is what you `require('./models/File')` should receive)
module.exports = mongoose.model('File', fileSchema);

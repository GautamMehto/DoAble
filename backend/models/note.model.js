const mongoose = require("mongoose");
const Schema = mongoose.Schema;

const noteSchema = new Schema({
  title: {
    required: true,
    type: String,
  },
  content: {
    type: String,
    required: true, //required constraint to ensure that every note must have an email address
  },
  tags: { type: [String], default: [] },
  isPinned: { type: Boolean, default: false },
  userId: { type: String, required: true },
  createdOn: { type: Date, default: new Date().getTime() },
  isComplete : {type: Boolean , default: false},
  isEdit:{type:Boolean , default :false}
});

module.exports = mongoose.model("Note", noteSchema);

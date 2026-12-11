const mongoose = require('mongoose');

const handbookChunkSchema = new mongoose.Schema(
  {
    sourceTitle: {
      type: String,
      required: true,
      index: true,
    },
    department: {
      type: String,
      default: 'All',
      index: true,
    },
    chunkIndex: {
      type: Number,
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    embedding: {
      type: [Number],
      default: [],
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('HandbookChunk', handbookChunkSchema);

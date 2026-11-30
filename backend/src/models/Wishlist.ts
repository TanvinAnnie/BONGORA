
import mongoose, { Document, Schema } from "mongoose";

export interface IWishlist extends Document {
  customer: mongoose.Types.ObjectId;
  products: mongoose.Types.ObjectId[];
  createdAt: Date;
  updatedAt: Date;
}

const wishlistSchema = new Schema<IWishlist>(
  {
    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    products: [
      {
        type: Schema.Types.ObjectId,
        ref: "Product",
      },
    ],
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

const Wishlist = mongoose.model<IWishlist>(
  "Wishlist",
  wishlistSchema
);

export default Wishlist;

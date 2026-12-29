import { vt as createLucideIcon } from "./index-J6sQP_Pz.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ImagePlus = createLucideIcon("image-plus", [
	["path", {
		d: "M16 5h6",
		key: "1vod17"
	}],
	["path", {
		d: "M19 2v6",
		key: "4bpg5p"
	}],
	["path", {
		d: "M21 11.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7.5",
		key: "1ue2ih"
	}],
	["path", {
		d: "m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21",
		key: "1xmnt7"
	}],
	["circle", {
		cx: "9",
		cy: "9",
		r: "2",
		key: "af1f0g"
	}]
]);
// src/utils/imageCompressor.ts
/**
* Compresses and resizes mobile camera photos in the browser before upload
* so 4G uploads are faster and storage stays light.
* Falls back gracefully to the original file if compression fails.
*/
async function compressImageFile(file, options = {}) {
	const maxDimension = options.maxDimension ?? 1600;
	const quality = options.quality ?? .82;
	if (!file.type.startsWith("image/")) return file;
	if (file.type === "image/gif" || file.type === "image/svg+xml") return file;
	if (file.size <= 307200) return file;
	let objectUrl = null;
	try {
		objectUrl = URL.createObjectURL(file);
		const img = await new Promise((resolve, reject) => {
			const el = new Image();
			el.onload = () => resolve(el);
			el.onerror = () => reject(/* @__PURE__ */ new Error("load failed"));
			el.src = objectUrl;
		});
		const { naturalWidth: width, naturalHeight: height } = img;
		if (!width || !height) return file;
		const scale = Math.min(1, maxDimension / Math.max(width, height));
		const targetWidth = Math.max(1, Math.round(width * scale));
		const targetHeight = Math.max(1, Math.round(height * scale));
		const canvas = document.createElement("canvas");
		canvas.width = targetWidth;
		canvas.height = targetHeight;
		const ctx = canvas.getContext("2d");
		if (!ctx) return file;
		const outputType = file.type === "image/png" && file.size < 1258291.2 ? "image/png" : "image/jpeg";
		if (outputType === "image/jpeg") {
			ctx.fillStyle = "#ffffff";
			ctx.fillRect(0, 0, targetWidth, targetHeight);
		}
		ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
		const blob = await new Promise((resolve) => {
			canvas.toBlob(resolve, outputType, outputType === "image/jpeg" ? quality : void 0);
		});
		if (!blob || blob.size >= file.size) return file;
		const ext = outputType === "image/png" ? "png" : "jpg";
		const baseName = file.name.replace(/\.[^.]+$/, "") || "imagem";
		return new File([blob], `${baseName}.${ext}`, {
			type: outputType,
			lastModified: Date.now()
		});
	} catch {
		return file;
	} finally {
		if (objectUrl) URL.revokeObjectURL(objectUrl);
	}
}
export { ImagePlus as n, compressImageFile as t };

export default function UploadBox({ onFile }) {
  return (
    <label className="block rounded-2xl border-2 border-dashed p-8 text-center bg-white hover:bg-gray-50 cursor-pointer">
      <div className="font-medium">Drop CSV here or click to browse</div>
      <input type="file" accept=".csv" className="hidden" onChange={(e)=>onFile(e.target.files?.[0])}/>
    </label>
  );
}

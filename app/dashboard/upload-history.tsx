"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client-api";
type Upload = { id: string; name: string; size: number; createdAt: string };
export default function UploadHistory({ version }: { version: number }) {
  const [files,setFiles] = useState<Upload[]>([]);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [reload,setReload] = useState(0);
  useEffect(()=>{let active=true;api<{uploads:Upload[]}>("uploads").then(body=>{if(active){setFiles(body.uploads);setError("");}}).catch(cause=>{if(active)setError(cause.message);});return()=>{active=false;};},[version,reload]);
  async function download(id: string) {
    setBusy(true);setError("");
    try {const {url}=await api<{url:string}>("uploads/"+id);window.location.assign(url);}
    catch(cause){setError(cause instanceof Error?cause.message:"Could not download file.");}finally{setBusy(false);}
  }
  async function remove(id: string) {
    setBusy(true);setError("");
    try {await api("uploads/"+id,{method:"DELETE"});setFiles(old=>old.filter(file=>file.id!==id));}
    catch(cause){setError(cause instanceof Error?cause.message:"Could not remove file.");}finally{setBusy(false);}
  }
  return <details className="saved-files"><summary>Saved files <span>{files.length}</span></summary><p>Your private originals. Deleting a file does not delete reviewed expenses.</p>{error&&<p className="dash-error" role="alert">{error} <button className="dash-link" onClick={()=>setReload(n=>n+1)}>Retry</button></p>}{files.length?<ul>{files.map(file=><li key={file.id}><div><strong>{file.name}</strong><small>{Math.ceil(file.size/1024)} KB · {new Date(file.createdAt).toLocaleDateString("en-IN")}</small></div><button className="dash-link" disabled={busy} onClick={()=>download(file.id)}>Download</button><button className="dash-link" disabled={busy} onClick={()=>remove(file.id)}>Delete file</button></li>)}</ul>:<p>No saved files yet.</p>}</details>;
}

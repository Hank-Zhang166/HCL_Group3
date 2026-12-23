package cn.tsinghua.qxyk;

import android.content.*;
import android.database.Cursor;
import android.net.Uri;
import android.provider.MediaStore;
import android.util.Log;
import org.json.*;
import java.io.*;
import java.util.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import static android.provider.MediaStore.MediaColumns.*;

/** Retained submissions are the source of truth. Only the aggregate is published as XLSX. */
final class ResearchArchive {
    static final String BASE="Download/清闲易刻/", TITLE="清闲易刻测试汇总.xlsx";
    static final String FORMAT="qxyk.single.4.4";
    static final String ID="Q[A-F0-9]{10}";
    static final Uri DOWNLOAD=MediaStore.Downloads.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
    private final Context context;
    private final ContentResolver resolver;
    private final File home;
    private final SharedPreferences settings;
    int count,skipped,duplicates,added,old;
    private final List<File> addedFiles=new ArrayList<>();

    ResearchArchive(Context c){
        context=c;
        resolver=c.getContentResolver();
        home=new File(c.getFilesDir(),"study-archive");
        settings=c.getSharedPreferences("archive",Context.MODE_PRIVATE);
    }
    static int lastCount(Context c){return c.getSharedPreferences("archive",Context.MODE_PRIVATE).getInt("count",0);}
    private static void copy(InputStream in,OutputStream out,long max)throws IOException{
        if(in==null||out==null)throw new IOException("无法打开文件");
        byte[] bytes=new byte[65536];long total=0;int n;
        while((n=in.read(bytes))!=-1){
            total+=n;if(total>max)throw new IOException("文件过大");
            out.write(bytes,0,n);
        }
        out.flush();
    }
    private File transfer(Uri uri)throws IOException{
        File tmp=File.createTempFile("import_",".source",context.getCacheDir());
        try(InputStream in=resolver.openInputStream(uri);OutputStream out=new FileOutputStream(tmp)){
            copy(in,out,32L*1024*1024);
        }catch(IOException|RuntimeException ex){tmp.delete();throw ex;}
        return tmp;
    }
    private Uri findOutput(){
        try(Cursor r=resolver.query(DOWNLOAD,new String[]{_ID},RELATIVE_PATH+"=? AND "+DISPLAY_NAME+"=?",new String[]{BASE,TITLE},null)){
            if(r!=null&&r.moveToFirst())return ContentUris.withAppendedId(DOWNLOAD,r.getLong(0));
        }
        return null;
    }
    private void writeUri(File f,Uri dest)throws IOException{
        try(InputStream in=new FileInputStream(f);OutputStream out=resolver.openOutputStream(dest,"wt")){
            copy(in,out,Long.MAX_VALUE);
        }
    }
    // Back up the previous public bytes while overwriting its existing URI.
    private void replace(File source)throws Exception{
        Uri dest=findOutput();
        boolean fresh=dest==null;
        File prior=null;
        if(fresh){
            ContentValues v=new ContentValues();
            v.put(DISPLAY_NAME,TITLE);v.put(MIME_TYPE,"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
            v.put(RELATIVE_PATH,BASE);v.put(IS_PENDING,1);
            dest=resolver.insert(DOWNLOAD,v);
            if(dest==null)throw new IOException("不能新建汇总表");
        }else{
            prior=File.createTempFile("previous_",".xlsx",context.getCacheDir());
            try(InputStream in=resolver.openInputStream(dest);OutputStream out=new FileOutputStream(prior)){copy(in,out,Long.MAX_VALUE);}
            catch(Exception e){prior.delete();throw e;}
        }
        try{
            writeUri(source,dest);
            if(fresh){
                ContentValues ready=new ContentValues();ready.put(IS_PENDING,0);
                if(resolver.update(dest,ready,null,null)!=1)throw new IOException("未完成写入");
            }
        }catch(Exception e){
            if(fresh)resolver.delete(dest,null,null);else writeUri(prior,dest);
            throw e;
        }finally{if(prior!=null)prior.delete();}
    }
    private void retain(File temp,File target)throws IOException{
        if(target.exists())throw new IOException("已有此编号");
        Files.move(temp.toPath(),target.toPath());
        addedFiles.add(target);
    }
    private File temp()throws IOException{return File.createTempFile("study_",".tmp",home);}
    private void adoptLocal(Workbook book,File session,boolean valid)throws Exception{
        String id=session.getName();
        if(!id.matches(ID))throw new IOException("无效编号");
        File dest=new File(home,id+".jsonl");
        if(dest.isFile())return;
        File tmp=temp();
        try{
            try(BufferedReader src=Files.newBufferedReader(new File(session,"timeline.jsonl").toPath(),StandardCharsets.UTF_8);
                BufferedWriter out=Files.newBufferedWriter(tmp.toPath(),StandardCharsets.UTF_8)){
                JSONObject meta=new JSONObject(src.readLine());
                if(!id.equals(meta.optString("code")))throw new IOException("编号不一致");
                meta.put("hasVideo",valid);
                out.write(meta.toString());out.newLine();
                String line;while((line=src.readLine())!=null){out.write(line);out.newLine();}
            }
            retain(tmp,dest);
            if(!book.append(dest,valid))throw new IOException("重复会话");
            added++;
        }finally{tmp.delete();}
    }
    private void migrateLegacy(Workbook book){
        // 4.2 / 4.3 wrote an inline-string workbook per id. Scan only the original app's exact path pattern.
        String[] cols={_ID,DISPLAY_NAME,RELATIVE_PATH};
        try(Cursor c=resolver.query(DOWNLOAD,cols,RELATIVE_PATH+" LIKE ? AND "+DISPLAY_NAME+" LIKE ?",new String[]{BASE+"Q%/","Q%.xlsx"},null)){
            while(c!=null&&c.moveToNext()){
                String name=c.getString(1);
                if(name==null||!name.matches(ID+"\\.xlsx"))continue;
                String code=name.substring(0,11);
                if(!(BASE+code+"/").equals(c.getString(2))||new File(home,name).exists())continue;
                try{
                    File f=transfer(ContentUris.withAppendedId(DOWNLOAD,c.getLong(0)));
                    try{legacy(book,f,name);}finally{f.delete();}
                }catch(Exception ignored){skipped++;}
            }
        }catch(Exception e){skipped++;}
    }
    private void legacy(Workbook book,File source,String name)throws Exception{
        // Validate the original sheet structure and id before taking it into the archive.
        Workbook test=new Workbook();
        if(!test.importLegacy(source)||test.count()!=1)throw new IOException("不是单人记录");
        String id=new Legacy43(source).code;
        if(name!=null&&!name.equals(id+".xlsx"))throw new IOException("编号与文件名不一致");
        File dest=new File(home,id+".xlsx");
        if(dest.exists()||new File(home,id+".jsonl").exists()){duplicates++;return;}
        File tmp=temp();
        try{
            Files.copy(source.toPath(),tmp.toPath(),java.nio.file.StandardCopyOption.REPLACE_EXISTING);
            retain(tmp,dest);
        }finally{tmp.delete();}
        try{
            if(!book.importLegacy(dest)){dest.delete();duplicates++;return;}
        }catch(Exception failure){dest.delete();throw failure;}
        old++;
    }
    private void takePacket(Workbook book,File f)throws Exception{
        try(InputStream probe=new FileInputStream(f)){
            if(probe.read()=='P'){legacy(book,f,null);return;}
        }
        if(f.length()>16*1024*1024)throw new IOException("记录过大");
        JSONObject packet=new JSONObject(new String(Files.readAllBytes(f.toPath()),StandardCharsets.UTF_8));
        if(!FORMAT.equals(packet.optString("format")))throw new IOException("无法识别记录");
        JSONObject meta=packet.getJSONObject("session");
        String id=meta.getString("code");
        if(!id.matches(ID)||!meta.optBoolean("consent")||!meta.optString("version").startsWith("4.4."))throw new IOException("授权或版本缺失");
        File dest=new File(home,id+".jsonl");
        if(dest.exists()||new File(home,id+".xlsx").exists()){duplicates++;return;}
        JSONArray events=packet.getJSONArray("events");
        if(events.length()==0)throw new IOException("空记录");
        File tmp=temp();
        try{
            try(BufferedWriter out=Files.newBufferedWriter(tmp.toPath(),StandardCharsets.UTF_8)){
                out.write(meta.toString());out.newLine();
                long last=-1;
                for(int i=0;i<events.length();i++){
                    JSONArray e=events.getJSONArray(i);
                    if(e.length()!=11||e.getInt(3)<0||e.getInt(3)>11||e.getLong(0)<last||e.getLong(1)<0||e.getLong(1)>e.getLong(0))
                        throw new IOException("事件格式错误");
                    last=e.getLong(0);out.write(e.toString());out.newLine();
                }
            }
            Workbook test=new Workbook();
            if(!test.append(tmp,meta.optBoolean("hasVideo")))throw new IOException("无法识别数据");
            retain(tmp,dest);
            if(!book.append(dest,meta.optBoolean("hasVideo")))throw new IOException("编号冲突");
            added++;
        }finally{tmp.delete();}
    }
    static void packet(Context c,String id)throws Exception{
        if(!id.matches(ID))throw new IOException("编号无效");
        File f=new File(c.getFilesDir(),"study-archive/"+id+".jsonl");
        File share=RecordProvider.packet(c,id);
        try(BufferedReader r=Files.newBufferedReader(f.toPath(),StandardCharsets.UTF_8);
            BufferedWriter out=Files.newBufferedWriter(share.toPath(),StandardCharsets.UTF_8)){
            out.write("{\"format\":\""+FORMAT+"\",\"session\":"+new JSONObject(r.readLine()).toString()+",\"events\":[");
            String line;boolean first=true;
            while((line=r.readLine())!=null){
                JSONArray data;
                try{data=new JSONArray(line);}catch(JSONException ignore){continue;}
                if(!first)out.write(',');out.write(data.toString());first=false;
            }
            out.write("]}");
        }
    }
    private static final Object LOCK=new Object();
    void refresh(File session,boolean hasVideo,List<Uri> imports)throws Exception{
        synchronized(LOCK){
            if(!home.isDirectory()&&!home.mkdirs())throw new IOException("无法建立存档");
            File out=temp();
            try{
                Workbook book=new Workbook();
                File[] records=home.listFiles(f->f.isFile()&&f.getName().matches(ID+"\\.(jsonl|xlsx)"));
                if(records==null)throw new IOException("无法读取存档");
                Arrays.sort(records,Comparator.comparingLong(File::lastModified).thenComparing(File::getName));
                for(File f:records){
                    if(f.getName().endsWith(".xlsx"))book.importLegacy(f);
                    else{
                        boolean video;
                        try(BufferedReader src=Files.newBufferedReader(f.toPath(),StandardCharsets.UTF_8)){video=new JSONObject(src.readLine()).optBoolean("hasVideo");}
                        book.append(f,video);
                    }
                }
                migrateLegacy(book);
                if(session!=null)adoptLocal(book,session,hasVideo);
                if(imports!=null)for(Uri uri:imports){
                    try{
                        File incoming=transfer(uri);
                        try{takePacket(book,incoming);}finally{incoming.delete();}
                    }catch(Exception e){skipped++;Log.w("QXYK","Skipped unsupported import: "+e.getClass().getSimpleName());}
                }
                count=book.count();
                if(count>0){
                    book.save(context,out);
                    replace(out);
                }
                settings.edit().putInt("count",count).commit();
            }catch(Exception e){
                for(File f:addedFiles)f.delete();
                throw e;
            }finally{out.delete();}
        }
    }
}

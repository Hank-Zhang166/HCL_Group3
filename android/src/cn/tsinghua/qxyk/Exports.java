package cn.tsinghua.qxyk;

import android.content.*;
import android.net.Uri;
import android.provider.MediaStore;
import android.media.MediaMetadataRetriever;
import android.util.Log;
import java.io.*;
import java.util.*;

final class Exports {
    private final Context context;
    private final ContentResolver resolver;
    Exports(Context context){this.context=context;resolver=context.getContentResolver();}
    static boolean hasMovie(File file){
        if(!file.isFile()||file.length()<1024)return false;
        MediaMetadataRetriever r=new MediaMetadataRetriever();
        try{
            r.setDataSource(file.getPath());
            return "yes".equals(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_HAS_VIDEO))
                    &&"yes".equals(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_HAS_AUDIO))
                    &&Long.parseLong(r.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION))>0;
        }catch(Exception e){return false;}
        finally{try{r.release();}catch(Exception ignored){}}
    }
    int total, skipped;
    ArrayList<Uri> publish(File folder)throws Exception{
        String code=folder.getName();
        File video=new File(folder,code+".mp4");
        boolean include=hasMovie(video);
        ResearchArchive archive=new ResearchArchive(context);
        ArrayList<Uri> saved=new ArrayList<>();
        try{
            if(include)stage(video,code,"video/mp4",saved);
            ContentValues ready=new ContentValues();
            ready.put(MediaStore.MediaColumns.IS_PENDING,0);
            for(Uri uri:saved)if(resolver.update(uri,ready,null,null)!=1)throw new IOException("未完成写入");
            archive.refresh(folder,include,null);
            total=archive.count; skipped=archive.skipped;
        }catch(Exception e){
            for(Uri uri:saved)try{resolver.delete(uri,null,null);}catch(Exception ignored){}
            throw e;
        }
        saved.add(0,RecordProvider.uri(code));
        erase(folder);
        return saved;
    }
    void stage(File file,String code,String mime,ArrayList<Uri> files)throws IOException{
        ContentValues v=new ContentValues();
        v.put(MediaStore.MediaColumns.DISPLAY_NAME,file.getName());
        v.put(MediaStore.MediaColumns.MIME_TYPE,mime);
        v.put(MediaStore.MediaColumns.RELATIVE_PATH,"Download/清闲易刻/"+code+"/");
        v.put(MediaStore.MediaColumns.IS_PENDING,1);
        Uri uri=resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,v);
        if(uri==null)throw new IOException("无法访问下载目录");
        files.add(uri);
        try(InputStream in=new FileInputStream(file);OutputStream out=resolver.openOutputStream(uri,"w")){
            if(out==null)throw new IOException("没有可用空间");
            byte[] buffer=new byte[131072];int len;
            while((len=in.read(buffer))!=-1)out.write(buffer,0,len);
        }
    }
    static void erase(File dir){
        File[] files=dir.listFiles();
        if(files!=null)for(File f:files)if(f.isFile()&&!f.delete())Log.w("Exports","Temporary file not removed");
        dir.delete();
    }
}

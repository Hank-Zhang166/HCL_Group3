package cn.tsinghua.qxyk;

import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;

/** Non-exported, read-only, grant access only to one explicitly shared submission. */
public final class RecordProvider extends ContentProvider {
    static final String AUTHORITY="cn.tsinghua.qxyk.course.record";
    static Uri uri(String id){return Uri.parse("content://"+AUTHORITY+"/"+id+".json");}
    static File packet(Context c,String code){return new File(c.getCacheDir(),code+".json");}
    private File resolve(Uri uri){
        String file=uri.getLastPathSegment();
        if(!AUTHORITY.equals(uri.getAuthority())||uri.getPathSegments().size()!=1||file==null||
           !file.matches("Q[A-F0-9]{10}\\.json"))throw new IllegalArgumentException("编号无效");
        return new File(getContext().getCacheDir(),file);
    }
    @Override public boolean onCreate(){return true;}
    @Override public String getType(Uri uri){resolve(uri);return "application/json";}
    @Override public ParcelFileDescriptor openFile(Uri uri,String mode)throws FileNotFoundException{
        if(!mode.equals("r"))throw new FileNotFoundException();
        return ParcelFileDescriptor.open(resolve(uri),ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri uri,String[] projection,String selection,String[] args,String order){
        File f=resolve(uri);
        if(projection==null)projection=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor cursor=new MatrixCursor(projection,1);
        MatrixCursor.RowBuilder row=cursor.newRow();
        for(String col:projection){
            if(OpenableColumns.DISPLAY_NAME.equals(col))row.add(f.getName());
            else if(OpenableColumns.SIZE.equals(col))row.add(f.length());
            else row.add(null);
        }
        return cursor;
    }
    @Override public Uri insert(Uri uri,ContentValues v){throw new UnsupportedOperationException();}
    @Override public int update(Uri uri,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
    @Override public int delete(Uri uri,String s,String[] a){throw new UnsupportedOperationException();}
}

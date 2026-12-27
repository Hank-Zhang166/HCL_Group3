package cn.tsinghua.qxyk;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.os.*;
import android.util.Log;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

public final class MainActivity extends Activity {
    static final String ORIGIN="https://appassets.androidplatform.net/";
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private WebView web;
    private volatile AppRecorder recorder;
    private volatile StudyLog session;
    private JSONObject pending;
    private volatile boolean exporting,starting;
    private boolean background,failed;
    private File root,recovery;
    private ArrayList<Uri> shared;
    private ValueCallback<Uri[]> picker;
    private int startX,startY;
    private long down;

    @Override @SuppressLint("SetJavaScriptEnabled") public void onCreate(Bundle state){
        super.onCreate(state);
        root=new File(getFilesDir(),"unsaved");
        root.mkdirs();
        File[] rest=root.listFiles(f->f.isDirectory()&&new File(f,"timeline.jsonl").length()>0);
        if(rest!=null&&rest.length>0)recovery=rest[0];
        FrameLayout frame=new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(250,248,250));
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v,insets)->{
                Insets safe=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(safe.left,safe.top,safe.right,safe.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        web=new WebView(this);
        frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
        setContentView(frame);
        WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags&ApplicationInfo.FLAG_DEBUGGABLE)!=0);
        WebSettings s=web.getSettings();
        s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setTextZoom(100);
        web.addJavascriptInterface(new StudyBridge(),"Experiment");
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView w,WebResourceRequest req){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView w,WebResourceRequest req){
                Uri uri=req.getUrl();String path=uri.getPath();
                if(uri.toString().startsWith(ORIGIN)&&path!=null&&!path.contains("..")&&!path.endsWith("xlsx")){
                    String mime=MimeTypeMap.getSingleton().getMimeTypeFromExtension(MimeTypeMap.getFileExtensionFromUrl(uri.toString()));
                    if(path.endsWith(".js"))mime="text/javascript";
                    if(path.endsWith(".svg"))mime="image/svg+xml";
                    if(path.endsWith(".css"))mime="text/css";
                    try{return new WebResourceResponse(mime,"UTF-8",getAssets().open(path.substring(1)));}catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",null,new ByteArrayInputStream(new byte[0]));
            }
            @Override public void onPageFinished(WebView view,String url){
                if(recovery!=null&&!exporting)signal("recover",recovery.getName());
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams params){
                if(session!=null){cb.onReceiveValue(null);return true;}
                if(picker!=null)picker.onReceiveValue(null);
                picker=cb;
                try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("image/*").addCategory(Intent.CATEGORY_OPENABLE),12);}
                catch(Exception e){picker=null;cb.onReceiveValue(null);}
                return true;
            }
            @Override public boolean onConsoleMessage(ConsoleMessage msg){
                if(msg.messageLevel()==ConsoleMessage.MessageLevel.ERROR)Log.e("QXYK",msg.message()+" @"+msg.lineNumber());
                return true;
            }
        });
        web.loadUrl(ORIGIN+"index.html");
    }
    @Override protected void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);
        if(req==44&&result==RESULT_OK&&data!=null&&session==null&&!exporting){
            ArrayList<Uri> files=new ArrayList<>();
            ClipData selection=data.getClipData();
            if(selection!=null){
                for(int i=0;i<selection.getItemCount();i++){
                    Uri u=selection.getItemAt(i).getUri();
                    if(u!=null&&"content".equals(u.getScheme()))files.add(u);
                }
            }else if(data.getData()!=null&&"content".equals(data.getData().getScheme()))files.add(data.getData());
            if(!files.isEmpty())refreshArchive(files);
        }
        if(req==13&&result==RESULT_OK&&data!=null){
            Uri selected=data.getData();
            if(selected!=null&&"content".equals(selected.getScheme())){
                try{startActivity(new Intent(Intent.ACTION_VIEW).setDataAndType(selected,getContentResolver().getType(selected))
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION));}
                catch(ActivityNotFoundException|SecurityException unavailable){
                    Toast.makeText(this,"手机上没有能打开此文件的应用，可返回后分享给研究者。",Toast.LENGTH_LONG).show();
                }
            }
        }
        if(req==12&&picker!=null){
            Uri target=data!=null?data.getData():null;
            picker.onReceiveValue(result==RESULT_OK&&target!=null&&"content".equals(target.getScheme())?new Uri[]{target}:null);
            picker=null;
        }
    }
    @Override public boolean dispatchTouchEvent(MotionEvent e){
        StudyLog current=session;
        if(current!=null){
            int x=Math.round(e.getX()/getResources().getDisplayMetrics().density);
            int y=Math.round((e.getY()-web.getTop())/getResources().getDisplayMetrics().density);
            switch(e.getActionMasked()){
                case MotionEvent.ACTION_DOWN:
                    down=e.getEventTime();startX=x;startY=y;current.gesture("触摸开始","",x,y,0);break;
                case MotionEvent.ACTION_UP:case MotionEvent.ACTION_CANCEL:
                    long ms=e.getEventTime()-down;
                    String type=e.getActionMasked()==MotionEvent.ACTION_CANCEL?"触摸取消":
                        Math.hypot(x-startX,y-startY)>10?"滑动":ms>500?"长按":"触摸结束";
                    current.gesture(type,"起点 "+startX+", "+startY,x,y,ms);break;
                case MotionEvent.ACTION_POINTER_DOWN:case MotionEvent.ACTION_POINTER_UP:
                    current.gesture("多点触摸","触点数 "+e.getPointerCount(),x,y,0);
            }
        }
        return super.dispatchTouchEvent(e);
    }
    private void signal(String event,String data){
        if(!isDestroyed())web.evaluateJavascript("window.studySignal&&window.studySignal("+JSONObject.quote(event)+","+JSONObject.quote(data)+")",null);
    }
    private final class StudyBridge{
        @JavascriptInterface public void start(String config){
            runOnUiThread(()->{
                if(starting||session!=null)return;
                if(exporting||recovery!=null){signal("error","上一份记录还在处理，请等保存结束后再开始。");return;}
                try{
                    pending=new JSONObject(config);
                    if(!pending.optBoolean("consent"))throw new JSONException("no consent");
                    boolean av=pending.optBoolean("screen")&&pending.optBoolean("audio");
                    // 30 min at 2.5 Mbps video + 96 Kbps audio is ~584 MB. The temporary file and public copy coexist during export.
                    if(av&&getFilesDir().getUsableSpace()<1_300_000_000L){signal("error","录制和导出约需 1.3 GB 可用空间。请先清理空间，或取消录音录屏，仅记录操作。");return;}
                    starting=true;
                    if(av&&checkSelfPermission(Manifest.permission.RECORD_AUDIO)!=PackageManager.PERMISSION_GRANTED){
                        requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},11);
                    }else launch();
                }catch(Exception e){starting=false;signal("error","无法开始，请重新确认参加方式。");}
            });
        }
        @JavascriptInterface public long elapsedNet(){StudyLog c=session;return c==null?0:c.netNow();}
        @JavascriptInterface public int recordCount(){return ResearchArchive.lastCount(MainActivity.this);}
        @JavascriptInterface public void rebuild(){runOnUiThread(()->refreshArchive(null));}
        @JavascriptInterface public void importRecords(){runOnUiThread(()->{
            if(session!=null||exporting||starting||recovery!=null)return;
            Intent select=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*")
                .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true)
                .putExtra(DocumentsContract.EXTRA_INITIAL_URI,DocumentsContract.buildDocumentUri("com.android.externalstorage.documents","primary:Download"));
            try{startActivityForResult(select,44);}
            catch(ActivityNotFoundException e){notice("请先启用系统文件管理器。");}
        });}
        @JavascriptInterface public long elapsed(){StudyLog c=session;return c==null?0:c.now();}
        @JavascriptInterface public int level(){AppRecorder r=recorder;return r==null?0:r.microphoneLevel();}
        @JavascriptInterface public void event(String type,String detail){
            StudyLog c=session;if(c!=null)c.mark(type,detail);
        }
        @JavascriptInterface public void stage(int task,String page,String type,String detail){
            StudyLog c=session;if(c!=null&&task>=0&&task<=11)c.stage(task,page,type,detail);
        }
        @JavascriptInterface public void pause(String why){StudyLog c=session;if(c!=null)c.pause(why);}
        @JavascriptInterface public void resume(String help,String note){StudyLog c=session;if(c!=null)c.resume(help,note);}
        @JavascriptInterface public void finish(String state){runOnUiThread(()->end(state));}
        @JavascriptInterface public void retry(boolean delete){runOnUiThread(()->{
            if(exporting||recovery==null)return;
            if(delete){Exports.erase(recovery);recovery=null;signal("deleted","");}
            else publish(recovery);
        });}
        @JavascriptInterface public void share(){runOnUiThread(MainActivity.this::shareFiles);}
        @JavascriptInterface public void openFolder(){runOnUiThread(MainActivity.this::openExportFolder);}
        @JavascriptInterface public String lastExport(){return getPreferences(MODE_PRIVATE).getString("lastExport","");}
    }
    @Override public void onRequestPermissionsResult(int id,String[] perms,int[] grants){
        super.onRequestPermissionsResult(id,perms,grants);
        if(id!=11)return;
        if(grants.length==0||grants[0]!=PackageManager.PERMISSION_GRANTED){
            starting=false;signal("error","没有获得麦克风权限。可在系统设置里授权后重试，也可以取消勾选录音，仅记录操作。");
        }else web.postDelayed(this::launch,280);
    }
    private void launch(){
        if(!starting||isFinishing()||isDestroyed())return;
        if(!hasWindowFocus()){web.postDelayed(this::launch,250);return;}
        String code="Q"+UUID.randomUUID().toString().replace("-","").substring(0,10).toUpperCase(Locale.ROOT);
        boolean av=pending.optBoolean("screen")&&pending.optBoolean("audio");
        try{
            File dir=new File(root,code);
            if(!dir.mkdir())throw new IOException();
            failed=false;
            if(av){
                recorder=new AppRecorder(this,web,new File(dir,code+".mp4"),message->{
                    if(session==null)return;
                    failed=true;
                    session.mark("录制异常",message);
                    session.pause("录制异常");signal("interrupted",message);
                });
                recorder.start();
            }
            session=new StudyLog(root,code,pending,av);
            background=false;
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            signal("started",code);
        }catch(Exception ex){
            Log.e("QXYK","start",ex);
            if(recorder!=null){recorder.stop();recorder=null;}
            Exports.erase(new File(root,code));
            signal("error","录制未启动，请检查麦克风与存储空间后重试，或改用仅记录操作。");
        }finally{starting=false;}
    }
    private void end(String status){
        StudyLog c=session;
        if(c==null||exporting)return;
        session=null;
        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        c.finish(status);
        if(recorder!=null){
            boolean ok=recorder.stop();
            failed|=!ok;recorder=null;
        }
        if("删除".equals(status)){Exports.erase(c.folder);signal("deleted","");}
        else publish(c.folder);
    }
    private void publish(File dir){
        exporting=true;recovery=dir;
        io.execute(()->{
            try{
                Exports exports=new Exports(this);
                ArrayList<Uri> saved=exports.publish(dir);
                runOnUiThread(()->{
                    recovery=null;exporting=false;shared=saved;
                    getPreferences(MODE_PRIVATE).edit().putString("lastExport",dir.getName()).apply();
                    signal("saved",dir.getName()+"|"+saved.size()+"|"+failed+"|"+exports.total);
                });
            }catch(Exception e){
                Log.e("QXYK","export",e);
                runOnUiThread(()->{exporting=false;signal("retry","写入下载目录失败。数据已暂存在应用中，请腾出空间后重试。");});
            }
        });
    }
    private void notice(String msg){Toast.makeText(this,msg,Toast.LENGTH_LONG).show();}
    private void refreshArchive(List<Uri> inputs){refreshArchive(inputs,false);}
    private void refreshArchive(List<Uri> inputs,boolean showFolder){
        if(session!=null||exporting||starting||recovery!=null)return;
        exporting=true;notice("正在核对编号并生成汇总表…");
        io.execute(()->{
            try{
                ResearchArchive a=new ResearchArchive(this);
                a.refresh(null,false,inputs);
                runOnUiThread(()->{
                    exporting=false;
                    String summary="本机共 "+a.count+" 份，新增 "+a.added+" 份";
                    if(a.duplicates>0)summary+="，跳过重复 "+a.duplicates+" 份";
                    if(a.skipped>0)summary+="，未识别 "+a.skipped+" 份";
                    notice(summary);
                    web.evaluateJavascript("window.archiveChanged?.()",null);
                    if(showFolder&&a.count>0)openExportFolder();
                });
            }catch(Exception e){
                Log.e("QXYK","refresh",e);
                runOnUiThread(()->{exporting=false;notice("汇总失败，原始记录已保留。请关闭已打开的表格，检查存储空间后重试。");});
            }
        });
    }
    private void openExportFolder(){
        if(session!=null||exporting)return;
        if(ResearchArchive.lastCount(this)==0){refreshArchive(null,true);return;}
        Uri directory=DocumentsContract.buildDocumentUri("com.android.externalstorage.documents",
                "primary:"+ResearchArchive.DIRECTORY);
        Intent view=new Intent(Intent.ACTION_VIEW)
                .setDataAndType(directory,DocumentsContract.Document.MIME_TYPE_DIR)
                .putExtra(DocumentsContract.EXTRA_INITIAL_URI,directory);
        try{
            startActivity(view);
        }catch(ActivityNotFoundException|SecurityException unavailable){
            Intent pickerIntent=new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*")
                    .addCategory(Intent.CATEGORY_OPENABLE)
                    .putExtra(DocumentsContract.EXTRA_INITIAL_URI,directory);
            try{startActivityForResult(pickerIntent,13);}
            catch(ActivityNotFoundException|SecurityException missing){
                Toast.makeText(this,"请在文件管理器打开 下载/"+ResearchArchive.FOLDER,Toast.LENGTH_LONG).show();
            }
        }
    }
    private void shareFiles(){
        if(shared==null||shared.isEmpty()||exporting||session!=null)return;
        String id=getPreferences(MODE_PRIVATE).getString("lastExport","");
        ArrayList<Uri> files=new ArrayList<>(shared);
        if(!files.get(0).equals(RecordProvider.uri(id)))return;
        exporting=true;
        io.execute(()->{
            try{
                ResearchArchive.packet(this,id);
                runOnUiThread(()->{
                    exporting=false;
                    Intent send;
                    if(files.size()==1)send=new Intent(Intent.ACTION_SEND).setType("application/json").putExtra(Intent.EXTRA_STREAM,files.get(0));
                    else send=new Intent(Intent.ACTION_SEND_MULTIPLE).setType("*/*").putParcelableArrayListExtra(Intent.EXTRA_STREAM,files);
                    ClipData clip=ClipData.newUri(getContentResolver(),"清闲易刻 · 仅本次",files.get(0));
                    for(int i=1;i<files.size();i++)clip.addItem(new ClipData.Item(files.get(i)));
                    send.setClipData(clip);send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                    try{startActivity(Intent.createChooser(send,"仅分享本次记录"));}
                    catch(ActivityNotFoundException e){notice("没有可接收此文件的应用。");}
                });
            }catch(Exception e){
                runOnUiThread(()->{exporting=false;notice("本次数据包暂时无法生成，请先查看汇总表。");});
            }
        });
    }
    private void visibility(boolean active){
        StudyLog c=session;
        if(c==null||active==!background)return;
        background=!active;
        if(!active){
            c.visibility(false);
            if(recorder!=null)recorder.suspend();
        }else{
            if(recorder!=null)recorder.resume();
            c.visibility(true);signal("foreground","");
        }
    }
    @Override public void onWindowFocusChanged(boolean focused){super.onWindowFocusChanged(focused);visibility(focused);}
    @Override protected void onPause(){visibility(false);super.onPause();}
    @Override protected void onResume(){super.onResume();if(hasWindowFocus())visibility(true);}
    @Override public void onBackPressed(){
        if(session!=null)session.mark("系统返回","Android 返回键");
        web.evaluateJavascript("Boolean(window.studyBack?.() || window.marketBack?.())",v->{if(!"true".equals(v)&&session==null)moveTaskToBack(true);});
    }
    @Override protected void onDestroy(){
        if(session!=null){session.finish("意外中止");session=null;}
        if(recorder!=null)recorder.stop();
        io.shutdown();web.destroy();super.onDestroy();
    }
}

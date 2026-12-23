package cn.tsinghua.qxyk;

import java.io.*;
import java.util.*;
import java.util.zip.*;
import javax.xml.parsers.*;
import org.xml.sax.*;
import org.xml.sax.helpers.DefaultHandler;

/** Read only unedited 4.2/4.3 single-session Android sheets, without evaluating formulas or links. */
final class Legacy43 {
    private final Map<String,Object> meta=new LinkedHashMap<>();
    private final File file;
    final String code;
    final String version;
    private Object system;
    private int started;
    Legacy43(File file)throws IOException{
        this.file=file;
        try(ZipFile in=new ZipFile(file)){
            if(in.getEntry("xl/worksheets/sheet9.xml")!=null)throw new IOException("无需再次迁入汇总表");
            read(in,1,3,r->{
                String name=String.valueOf(r[0]);
                meta.put(name,r[1]);
                if("应用版本".equals(name))system=r[2];
            });
            code=String.valueOf(meta.get("匿名编号"));
            version=String.valueOf(meta.get("应用版本"));
            if(!code.matches("Q[A-F0-9]{10}")||!(version.startsWith("4.3.")||version.startsWith("4.2."))||meta.get("完成状态")==null)
                throw new IOException("非 4.2 或 4.3 单人记录");
        }
    }
    void details(List<List<Object[]>> dest)throws IOException{
        Object batch=meta.get("测试批次");
        try(ZipFile in=new ZipFile(file)){
            // Missing trailing fields in 4.2 remain empty. Earlier task order and labels are left intact.
            read(in,2,25,r->{
                if(!code.equals(r[0]))throw new IOException("匿名编号不符");
                if(r[1]!=null&&!r[1].toString().startsWith("T")&&r[3]!=null)started++;
                Object[] values=new Object[32];
                System.arraycopy(r,0,values,0,3);
                System.arraycopy(r,3,values,5,6);
                System.arraycopy(r,9,values,14,16);
                values[30]=batch;
                values[31]=version;
                dest.get(3).add(values);
            });
            read(in,4,8,r->dest.get(8).add(new Object[]{code,r[0],"旧版",r[1],r[2],r[3],r[4],r[5],r[6],r[7]}));
            read(in,5,4,r->dest.get(9).add(new Object[]{code,r[0],"旧版",r[1],r[2],r[3],null}));
            read(in,6,21,r->dest.get(4).add(r));
            if(version.startsWith("4.3."))read(in,7,10,r->dest.get(10).add(r));
            // Validate the event stream before committing any rows to the combined workbook.
            read(in,3,12,r->{});
        }
        dest.get(1).add(new Object[]{code,batch,meta.get("完成状态"),version,meta.get("开始时间"),meta.get("总时长（秒）"),
            meta.get("净计时（秒）"),started,null,null,null,null,meta.get("实际音视频"),meta.get("收音检查"),meta.get("累计暂停（秒）"),
            meta.get("事件条数"),"旧版迁入",meta.get("分配序列"),meta.get("自愿参与"),meta.get("同意录屏"),meta.get("同意录音"),
            system,null,meta.get("校内二手交易")});
    }
    void events(XlsxRows out)throws IOException{
        try(ZipFile in=new ZipFile(file)){
            read(in,3,12,r->{
                Object[] values=new Object[13];values[0]=code;
                System.arraycopy(r,0,values,1,12);
                out.row(values);
            });
        }
    }
    private static void read(ZipFile book,int sheet,int count,XlsxRows.Sink sink)throws IOException{
        ZipEntry entry=book.getEntry("xl/worksheets/sheet"+sheet+".xml");
        if(entry==null||entry.getSize()>128L*1024*1024)throw new IOException("旧表缺页或过大");
        try(BufferedInputStream in=new BufferedInputStream(book.getInputStream(entry))){
            // A 4.2/4.3 sheet has a fixed prologue. No DTDs, external resources or shared formulas.
            in.mark(1024);
            byte[] head=new byte[256];int len=in.read(head);in.reset();
            if(len<100||!new String(head,0,len,"UTF-8").startsWith("<?xml version=\"1.0\" encoding=\"utf-8\"?><x:worksheet "))
                throw new IOException("无法识别旧表结构");
            SAXParserFactory factory=SAXParserFactory.newInstance();
            factory.setNamespaceAware(true);
            factory.newSAXParser().parse(in,new DefaultHandler(){
                private Object[] row;
                private int col;
                private boolean text;
                private final StringBuilder value=new StringBuilder();
                @Override public InputSource resolveEntity(String pub,String sys)throws SAXException{throw new SAXException("非本地记录");}
                @Override public void startElement(String uri,String name,String tag,Attributes at)throws SAXException{
                    if("row".equals(name))row=Integer.parseInt(at.getValue("r"))>=6?new Object[count]:null;
                    if(row==null)return;
                    if("c".equals(name)){
                        col=at.getValue("r").charAt(0)-'B';
                        if(col<0||col>=count)throw new SAXException("旧表列号异常");
                    }
                    if("f".equals(name))throw new SAXException("不支持含公式的旧表");
                    if("t".equals(name)||"v".equals(name)){text=true;value.setLength(0);}
                }
                @Override public void characters(char[] data,int from,int len)throws SAXException{
                    if(text)value.append(data,from,len);
                    if(value.length()>32767)throw new SAXException("旧表文本过长");
                }
                @Override public void endElement(String uri,String name,String tag)throws SAXException{
                    if(row==null)return;
                    if("t".equals(name)||"v".equals(name)){
                        text=false;
                        row[col]="v".equals(name)?Double.valueOf(value.toString()):value.toString();
                    }
                    if("row".equals(name)){
                        try{sink.write(row);}catch(IOException ex){throw new SAXException(ex);}
                        row=null;
                    }
                }
            });
        }catch(ParserConfigurationException|SAXException|RuntimeException ex){throw new IOException("无法读取旧表 "+sheet,ex);}
    }
}



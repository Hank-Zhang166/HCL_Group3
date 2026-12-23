package cn.tsinghua.qxyk;

import org.json.JSONObject;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.regex.*;
import java.util.zip.*;

/** Populate the bundled template. Large event streams never reside in a single string. */
final class XlsxRows {
    interface Output { void emit(int sheet, XlsxRows output) throws IOException; }
    interface Sink { void write(Object[] values) throws IOException; }
    private static final Pattern TAG=Pattern.compile("xl/worksheets/sheet(\\d+)\\.xml");
    private static final Pattern CELL=Pattern.compile("<x:c r=\"([A-Z]+)\\d+\" s=\"(\\d+)\"");
    private static final Pattern WIDTH=Pattern.compile("<x:col min=\"(\\d+)\" max=\"\\d+\" width=\"([0-9.]+)\"");
    private static final Pattern CONTROLS=Pattern.compile("[\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\uFFFE\\uFFFF]");
    private final ArrayList<String> columns=new ArrayList<>();
    private final ArrayList<ArrayList<String>> styles=new ArrayList<>();
    private final int[] widths=new int[64];
    private final StringBuilder buf=new StringBuilder(2100);
    private final ZipOutputStream out;
    private final int sheet;
    private int index=6;

    static void save(InputStream template,File dest,Output data)throws IOException{
        int tabs=0;
        try(ZipInputStream in=new ZipInputStream(template);
            ZipOutputStream out=new ZipOutputStream(new BufferedOutputStream(new FileOutputStream(dest)))){
            byte[] buffer=new byte[8192];
            ZipEntry entry;
            while((entry=in.getNextEntry())!=null){
                String path=entry.getName();
                out.putNextEntry(new ZipEntry(path));
                Matcher match=TAG.matcher(path);
                int n=match.matches()?Integer.parseInt(match.group(1)):0;
                int len;
                if(n>0&&n<=13){
                    ByteArrayOutputStream buf=new ByteArrayOutputStream();
                    while((len=in.read(buffer))!=-1)buf.write(buffer,0,len);
                    new XlsxRows(out,buf.toString("UTF-8"),n,data);
                    tabs++;
                }else while((len=in.read(buffer))!=-1)out.write(buffer,0,len);
                out.closeEntry();
            }
            if(tabs!=13)throw new IOException("请使用 4.4 数据采集模板");
        }
    }
    private XlsxRows(ZipOutputStream out,String xml,int sheet,Output data)throws IOException{
        this.out=out;
        this.sheet=sheet;
        int anchor=xml.indexOf("<x:row r=\"6\""),end=xml.indexOf("</x:sheetData>");
        if(anchor<0||end<anchor)throw new IOException("模板格式异常");
        for(int k=6;k<=7;k++){
            int start=xml.indexOf("<x:row r=\""+k+"\"");
            Matcher m=CELL.matcher(xml.substring(start,xml.indexOf("</x:row>",start)));
            ArrayList<String> style=new ArrayList<>();
            while(m.find()){if(k==6)columns.add(m.group(1));style.add(m.group(2));}
            if(style.size()!=columns.size()||style.isEmpty())throw new IOException("模板样式缺失");
            styles.add(style);
        }
        Matcher widthsFound=WIDTH.matcher(xml);
        Arrays.fill(widths,15);
        while(widthsFound.find()){
            int key=Integer.parseInt(widthsFound.group(1))-2;
            if(key>=0&&key<widths.length)widths[key]=Math.max(8,(int)Double.parseDouble(widthsFound.group(2))-1);
        }
        write(xml.substring(0,anchor));
        data.emit(sheet,this);
        if(index==6)row(new Object[columns.size()]);
        write("</x:sheetData><x:autoFilter ref=\"B5:"+columns.get(columns.size()-1)+(index-1)+"\"/>");
        write(xml.substring(end+"</x:sheetData>".length()));
    }
    private void write(String text)throws IOException{out.write(text.getBytes(StandardCharsets.UTF_8));}

    // Only these built-in expressions may become formulas. All user text, including leading '=' or '+', is inline.
    private String formula(int col){
        String r=String.valueOf(index);
        if(sheet==2&&col==5)return "IF(E"+r+"&gt;0,F"+r+"/E"+r+",\"\")";
        if(sheet==12&&col==14)return "IF(O"+r+"&gt;0,F"+r+"/O"+r+",\"\")";
        if(sheet!=7)return null;
        if(col==2)return "IF(B"+r+"=\"\",\"\",COUNT(E"+r+":N"+r+"))";
        if(col!=1)return null;
        return "IF(COUNT(E"+r+":N"+r+")=10,2.5*(20+E"+r+"-F"+r+"+G"+r+"-H"+r+"+I"+r+"-J"+r+"+K"+r+"-L"+r+"+M"+r+"-N"+r+"),\"\")";
    }
    void row(Object[] values)throws IOException{
        if(index>1048576)throw new IOException("事件数超出 Excel 工作表行数限制");
        if(values.length!=columns.size())throw new IOException("表 "+sheet+" 列数异常 "+values.length+"/"+columns.size());
        ArrayList<String> style=styles.get(index%2);
        buf.setLength(0);
        int maxLines=1;
        for(int i=0;i<values.length;i++){
            Object value=values[i];
            String formula=formula(i);
            buf.append("<x:c s=\"").append(style.get(i)).append("\" r=\"").append(columns.get(i)).append(index).append("\"");
            if(formula!=null){
                if(value==null)buf.append(" t=\"str\"");
                buf.append("><x:f>").append(formula).append("</x:f><x:v>").append(value==null?"":value).append("</x:v>");
            }else if(value==null||value==JSONObject.NULL){buf.append("/>");continue;}
            else if(value instanceof Number&&Double.isFinite(((Number)value).doubleValue()))
                buf.append("><x:v>").append(value).append("</x:v>");
            else {
                String text=value.toString();
                if(text.isEmpty()){buf.append("/>");continue;}
                if(text.length()>32767)throw new IOException("某项记录超过 Excel 单元格字数限制");
                int width=0,lines=1;
                for(int p=0;p<text.length();p++){
                    char c=text.charAt(p);
                    if(c=='\n'){width=0;lines++;}
                    else if((width+=c<128?1:2)>widths[i]){lines++;width=c<128?1:2;}
                }
                maxLines=Math.max(maxLines,lines);
                String escaped=CONTROLS.matcher(text).replaceAll("").replace("&","&amp;").replace("<","&lt;").replace(">","&gt;");
                buf.append(" t=\"inlineStr\"><x:is><x:t xml:space=\"preserve\">").append(escaped).append("</x:t></x:is>");
            }
            buf.append("</x:c>");
        }
        write("<x:row r=\""+index+"\" ht=\""+Math.min(400,8+17*maxLines)+"\" customHeight=\"1\">");
        write(buf.append("</x:row>").toString());
        index++;
    }
}



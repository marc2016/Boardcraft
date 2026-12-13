package app.boardcraft.images;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilder;
import javax.xml.parsers.DocumentBuilderFactory;
import javax.xml.transform.OutputKeys;
import javax.xml.transform.Transformer;
import javax.xml.transform.TransformerFactory;
import javax.xml.transform.dom.DOMSource;
import javax.xml.transform.stream.StreamResult;

import org.w3c.dom.Attr;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NamedNodeMap;
import org.w3c.dom.Node;
import org.xml.sax.helpers.DefaultHandler;

/**
 * SVG images, made safe before they are stored: only drawing elements and their
 * presentation attributes are kept, so that nothing in them runs, loads from
 * elsewhere or links away, whatever the browser does with the file.
 */
final class SvgImages {

    static final String CONTENT_TYPE = "image/svg+xml";

    private static final String SVG = "http://www.w3.org/2000/svg";

    private static final String XLINK = "http://www.w3.org/1999/xlink";

    /** The size of an SVG that says nothing about its size, as browsers assume it. */
    private static final int DEFAULT_WIDTH = 300;

    private static final int DEFAULT_HEIGHT = 150;

    private static final int MAX_SIDE = 10_000;

    /** Elements that only draw. Everything else goes, with what is in it. */
    private static final Set<String> ELEMENTS = Set.of("svg", "g", "defs", "symbol", "use", "path", "rect",
            "circle", "ellipse", "line", "polyline", "polygon", "text", "tspan", "textPath", "title", "desc",
            "linearGradient", "radialGradient", "stop", "clipPath", "mask", "pattern", "marker", "image", "style",
            "filter", "feBlend", "feColorMatrix", "feComponentTransfer", "feComposite", "feConvolveMatrix",
            "feDiffuseLighting", "feDisplacementMap", "feDistantLight", "feDropShadow", "feFlood", "feFuncA",
            "feFuncB", "feFuncG", "feFuncR", "feGaussianBlur", "feImage", "feMerge", "feMergeNode",
            "feMorphology", "feOffset", "fePointLight", "feSpecularLighting", "feSpotLight", "feTile",
            "feTurbulence");

    /** Links that are unwrapped: their drawing stays, the link goes. */
    private static final Set<String> UNWRAPPED = Set.of("a", "switch");

    private static final Pattern URL = Pattern.compile("url\\(\\s*['\"]?\\s*([^)'\"\\s]*)", Pattern.CASE_INSENSITIVE);

    private static final Pattern RASTER = Pattern
        .compile("data:image/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=\\s]*");

    private static final Pattern LENGTH = Pattern.compile("\\s*([0-9]*\\.?[0-9]+(?:[eE][-+]?[0-9]+)?)\\s*(px)?\\s*");

    /** A cleaned SVG and its size in pixels. */
    record Cleaned(byte[] bytes, int width, int height) {
    }

    private SvgImages() {
    }

    /** The cleaned image, or empty if the bytes are no SVG document. */
    static Optional<Cleaned> clean(byte[] bytes) {
        String start = new String(bytes, 0, Math.min(bytes.length, 4096), StandardCharsets.UTF_8);
        if (!start.contains("<svg")) {
            return Optional.empty();
        }
        // Entities could expand without end or reach outside; real drawings do not need them.
        if (new String(bytes, StandardCharsets.UTF_8).contains("<!ENTITY")) {
            return Optional.empty();
        }
        try {
            Document document = parser().parse(new ByteArrayInputStream(bytes));
            Element root = document.getDocumentElement();
            if (!SVG.equals(root.getNamespaceURI()) || !"svg".equals(root.getLocalName())) {
                return Optional.empty();
            }
            cleanElement(root);
            int[] size = size(root);
            root.setAttribute("width", Integer.toString(size[0]));
            root.setAttribute("height", Integer.toString(size[1]));
            return Optional.of(new Cleaned(write(root), size[0], size[1]));
        }
        catch (Exception ex) {
            return Optional.empty();
        }
    }

    private static DocumentBuilder parser() throws Exception {
        DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
        factory.setNamespaceAware(true);
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setFeature("http://xml.org/sax/features/external-general-entities", false);
        factory.setFeature("http://xml.org/sax/features/external-parameter-entities", false);
        factory.setFeature("http://apache.org/xml/features/nonvalidating/load-external-dtd", false);
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_SCHEMA, "");
        factory.setXIncludeAware(false);
        factory.setExpandEntityReferences(false);
        DocumentBuilder builder = factory.newDocumentBuilder();
        builder.setErrorHandler(new DefaultHandler());
        builder.setEntityResolver((publicId, systemId) -> new org.xml.sax.InputSource(new ByteArrayInputStream(new byte[0])));
        return builder;
    }

    private static void cleanElement(Element element) {
        cleanAttributes(element);
        List<Node> children = new ArrayList<>();
        for (Node child = element.getFirstChild(); child != null; child = child.getNextSibling()) {
            children.add(child);
        }
        for (Node child : children) {
            switch (child.getNodeType()) {
                case Node.ELEMENT_NODE -> {
                    Element inner = (Element) child;
                    boolean drawing = SVG.equals(inner.getNamespaceURI());
                    if (drawing && UNWRAPPED.contains(inner.getLocalName())) {
                        cleanElement(inner);
                        while (inner.getFirstChild() != null) {
                            element.insertBefore(inner.getFirstChild(), inner);
                        }
                        element.removeChild(inner);
                    }
                    else if (drawing && ELEMENTS.contains(inner.getLocalName())) {
                        cleanElement(inner);
                        if ("style".equals(inner.getLocalName()) && !safeStyle(inner.getTextContent())) {
                            element.removeChild(inner);
                        }
                    }
                    else {
                        element.removeChild(child);
                    }
                }
                case Node.TEXT_NODE, Node.CDATA_SECTION_NODE -> {
                    // Text and the content of style elements stay.
                }
                default -> element.removeChild(child);
            }
        }
    }

    private static void cleanAttributes(Element element) {
        NamedNodeMap attributes = element.getAttributes();
        List<Attr> removed = new ArrayList<>();
        for (int i = 0; i < attributes.getLength(); i++) {
            Attr attribute = (Attr) attributes.item(i);
            if (!keeps(element, attribute)) {
                removed.add(attribute);
            }
        }
        removed.forEach(element::removeAttributeNode);
    }

    private static boolean keeps(Element element, Attr attribute) {
        String namespace = attribute.getNamespaceURI();
        String name = attribute.getLocalName() == null ? attribute.getName() : attribute.getLocalName();
        String value = attribute.getValue();
        if (XMLConstants.XMLNS_ATTRIBUTE_NS_URI.equals(namespace)) {
            // Declarations of other namespaces are left out on output anyway.
            return SVG.equals(value) || XLINK.equals(value);
        }
        if (XMLConstants.XML_NS_URI.equals(namespace)) {
            return "space".equals(name) || "lang".equals(name);
        }
        boolean link = "href".equals(name) && (namespace == null || XLINK.equals(namespace));
        if (namespace != null && !link) {
            return false;
        }
        String lower = name.toLowerCase(Locale.ROOT);
        if (lower.startsWith("on")) {
            return false;
        }
        if (link) {
            String target = value.strip();
            String kind = element.getLocalName();
            boolean picture = "image".equals(kind) || "feImage".equals(kind);
            return target.startsWith("#") || (picture && RASTER.matcher(target).matches());
        }
        String flattened = value.toLowerCase(Locale.ROOT).replaceAll("\\s", "");
        if (flattened.contains("javascript:") || flattened.contains("expression(")) {
            return false;
        }
        return onlyLocalUrls(value);
    }

    private static boolean safeStyle(String css) {
        String flattened = css.toLowerCase(Locale.ROOT).replaceAll("\\s", "");
        return !flattened.contains("@import") && !flattened.contains("javascript:")
                && !flattened.contains("expression(") && !flattened.contains("\\") && onlyLocalUrls(css);
    }

    /** Whether every {@code url(…)} in the value points into the image itself. */
    private static boolean onlyLocalUrls(String value) {
        Matcher matcher = URL.matcher(value);
        while (matcher.find()) {
            if (!matcher.group(1).startsWith("#")) {
                return false;
            }
        }
        return true;
    }

    /** The size in pixels: from width and height, else from the view box, else the browsers' default. */
    private static int[] size(Element root) {
        Double width = length(root.getAttribute("width"));
        Double height = length(root.getAttribute("height"));
        double[] box = viewBox(root.getAttribute("viewBox"));
        if (width == null && height == null && box != null) {
            width = box[0];
            height = box[1];
        }
        else if (width == null && height != null) {
            width = box == null ? DEFAULT_WIDTH : height * box[0] / box[1];
        }
        else if (height == null && width != null) {
            height = box == null ? DEFAULT_HEIGHT : width * box[1] / box[0];
        }
        if (width == null) {
            width = (double) DEFAULT_WIDTH;
            height = (double) DEFAULT_HEIGHT;
        }
        return new int[] { side(width), side(height) };
    }

    private static int side(double value) {
        return (int) Math.max(1, Math.min(MAX_SIDE, Math.round(value)));
    }

    private static Double length(String value) {
        Matcher matcher = LENGTH.matcher(value);
        if (!matcher.matches()) {
            return null;
        }
        double length = Double.parseDouble(matcher.group(1));
        return length > 0 ? length : null;
    }

    private static double[] viewBox(String value) {
        String[] parts = value.strip().split("[\\s,]+");
        if (parts.length != 4) {
            return null;
        }
        try {
            double width = Double.parseDouble(parts[2]);
            double height = Double.parseDouble(parts[3]);
            return width > 0 && height > 0 ? new double[] { width, height } : null;
        }
        catch (NumberFormatException ex) {
            return null;
        }
    }

    private static byte[] write(Element root) throws Exception {
        TransformerFactory factory = TransformerFactory.newInstance();
        factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_DTD, "");
        factory.setAttribute(XMLConstants.ACCESS_EXTERNAL_STYLESHEET, "");
        Transformer transformer = factory.newTransformer();
        transformer.setOutputProperty(OutputKeys.ENCODING, "UTF-8");
        transformer.setOutputProperty(OutputKeys.OMIT_XML_DECLARATION, "no");
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        transformer.transform(new DOMSource(root), new StreamResult(out));
        return out.toByteArray();
    }
}

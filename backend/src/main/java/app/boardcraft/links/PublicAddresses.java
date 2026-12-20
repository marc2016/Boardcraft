package app.boardcraft.links;

import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;

/**
 * Tells public addresses of the internet from those of the own machine, of
 * private and internal networks, and from reserved ones, so that a link preview
 * never reaches into the network the server stands in (SSRF).
 */
final class PublicAddresses {

    private PublicAddresses() {
    }

    /** Whether a request to this address goes to the public internet. */
    static boolean isPublic(InetAddress address) {
        if (address.isAnyLocalAddress() || address.isLoopbackAddress() || address.isLinkLocalAddress()
                || address.isSiteLocalAddress() || address.isMulticastAddress()) {
            return false;
        }
        byte[] b = address.getAddress();
        if (address instanceof Inet4Address) {
            return isPublicV4(b, 0);
        }
        if (!(address instanceof Inet6Address) || b.length != 16) {
            return false;
        }
        // Unique local addresses, fc00::/7.
        if ((b[0] & 0xfe) == 0xfc) {
            return false;
        }
        // ::/96 (IPv4-compatible, :: and ::1 among them) and ::ffff:0:0/96 (IPv4-mapped): the IPv4 address decides.
        if (zeros(b, 0, 10) && ((b[10] == 0 && b[11] == 0) || (b[10] == (byte) 0xff && b[11] == (byte) 0xff))) {
            return isPublicV4(b, 12);
        }
        // NAT64, 64:ff9b::/96.
        if (b[0] == 0 && b[1] == 0x64 && b[2] == (byte) 0xff && b[3] == (byte) 0x9b && zeros(b, 4, 8)) {
            return isPublicV4(b, 12);
        }
        // 6to4, 2002::/16, carries an IPv4 address.
        if (b[0] == 0x20 && b[1] == 0x02) {
            return isPublicV4(b, 2);
        }
        // Documentation, 2001:db8::/32.
        if (b[0] == 0x20 && b[1] == 0x01 && b[2] == 0x0d && b[3] == (byte) 0xb8) {
            return false;
        }
        // Only global unicast, 2000::/3, is the internet.
        return (b[0] & 0xe0) == 0x20;
    }

    private static boolean isPublicV4(byte[] b, int at) {
        int a = b[at] & 0xff;
        int s = b[at + 1] & 0xff;
        int t = b[at + 2] & 0xff;
        return !(a == 0 // this network
                || a == 10 // private
                || (a == 100 && s >= 64 && s <= 127) // carrier-grade NAT
                || a == 127 // loopback
                || (a == 169 && s == 254) // link-local, cloud metadata
                || (a == 172 && s >= 16 && s <= 31) // private
                || (a == 192 && s == 0 && (t == 0 || t == 2)) // protocol assignments, documentation
                || (a == 192 && s == 88 && t == 99) // 6to4 relay
                || (a == 192 && s == 168) // private
                || (a == 198 && (s == 18 || s == 19)) // benchmarking
                || (a == 198 && s == 51 && t == 100) // documentation
                || (a == 203 && s == 0 && t == 113) // documentation
                || a >= 224); // multicast, reserved, broadcast
    }

    private static boolean zeros(byte[] b, int from, int to) {
        for (int i = from; i < to; i++) {
            if (b[i] != 0) {
                return false;
            }
        }
        return true;
    }
}

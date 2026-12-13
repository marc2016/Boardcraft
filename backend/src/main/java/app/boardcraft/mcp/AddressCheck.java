package app.boardcraft.mcp;

import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;

import org.springframework.stereotype.Component;

/**
 * Whether an address is on the public internet. The server fetches client
 * metadata documents from addresses strangers choose; this keeps it away from
 * its own machine and the networks behind it.
 */
@Component
public class AddressCheck {

    public boolean isPublic(InetAddress address) {
        if (address.isAnyLocalAddress() || address.isLoopbackAddress() || address.isLinkLocalAddress()
                || address.isSiteLocalAddress() || address.isMulticastAddress()) {
            return false;
        }
        byte[] b = address.getAddress();
        if (address instanceof Inet4Address) {
            return publicV4(b);
        }
        if (address instanceof Inet6Address) {
            // Unique local addresses fc00::/7.
            if ((b[0] & 0xfe) == 0xfc) {
                return false;
            }
            // IPv4-mapped (::ffff:a.b.c.d) and IPv4-compatible addresses: judged as IPv4.
            boolean leadingZeros = true;
            for (int i = 0; i < 10; i++) {
                leadingZeros &= b[i] == 0;
            }
            if (leadingZeros && ((b[10] == (byte) 0xff && b[11] == (byte) 0xff) || (b[10] == 0 && b[11] == 0))) {
                return publicV4(new byte[] { b[12], b[13], b[14], b[15] });
            }
            // 64:ff9b::/96 (NAT64) and 2001:db8::/32 (documentation).
            if (b[0] == 0 && b[1] == 0x64 && b[2] == (byte) 0xff && b[3] == (byte) 0x9b) {
                return publicV4(new byte[] { b[12], b[13], b[14], b[15] });
            }
            return !(b[0] == 0x20 && b[1] == 0x01 && b[2] == 0x0d && b[3] == (byte) 0xb8);
        }
        return false;
    }

    private static boolean publicV4(byte[] b) {
        int first = b[0] & 0xff;
        int second = b[1] & 0xff;
        return !(first == 0 || first == 10 || first == 127 || first >= 224
                || (first == 100 && second >= 64 && second < 128)
                || (first == 169 && second == 254)
                || (first == 172 && second >= 16 && second < 32)
                || (first == 192 && second == 168)
                || (first == 192 && second == 0 && (b[2] & 0xff) == 0)
                || (first == 192 && second == 0 && (b[2] & 0xff) == 2)
                || (first == 198 && (second == 18 || second == 19))
                || (first == 198 && second == 51 && (b[2] & 0xff) == 100)
                || (first == 203 && second == 0 && (b[2] & 0xff) == 113));
    }
}

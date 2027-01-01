package app.catcher.register;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "BankHttp")
public class BankHttpPlugin extends Plugin {

    @PluginMethod
    public void send(PluginCall call) {
        BankClient.send(
            getContext(),
            call.getData(),
            new BankClient.Listener() {
                @Override
                public void onReply(JSObject reply) {
                    call.resolve(reply);
                }

                @Override
                public void onFailure(String message) {
                    call.reject(message);
                }
            }
        );
    }
}

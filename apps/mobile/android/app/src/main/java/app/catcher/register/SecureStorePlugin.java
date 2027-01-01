package app.catcher.register;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "SecureStore")
public class SecureStorePlugin extends Plugin {

    private SecureStore store;

    @Override
    public void load() {
        store = new SecureStore(getContext());
    }

    @PluginMethod
    public void read(PluginCall call) {
        JSObject reply = new JSObject();
        reply.put("value", store.read(call.getString("name")));
        call.resolve(reply);
    }

    @PluginMethod
    public void write(PluginCall call) {
        store.write(call.getString("name"), call.getString("value"));
        call.resolve();
    }

    @PluginMethod
    public void remove(PluginCall call) {
        store.remove(call.getString("name"));
        call.resolve();
    }
}

package app.catcher.register;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "CodeReader")
public class CodeReaderPlugin extends Plugin {

    private CodeReader reader;

    @Override
    public void load() {
        reader = new CodeReader(getContext());
    }

    @PluginMethod
    public void prepare(PluginCall call) {
        reader.prepare(call::resolve, call::reject);
    }

    @PluginMethod
    public void read(PluginCall call) {
        reader.read(call.getString("image", ""), (code) -> call.resolve(new JSObject().put("code", code)), call::reject);
    }

    @Override
    protected void handleOnDestroy() {
        reader.close();
    }
}

import { runNativeMessagingHost } from "./native-host";
import { bridgeEndpoint } from "./paths";

runNativeMessagingHost(bridgeEndpoint());

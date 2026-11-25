import { createBullBoard } from "@bull-board/api";

import {
    BullMQAdapter,
} from "@bull-board/api/bullMQAdapter";

import {
    ExpressAdapter,
} from "@bull-board/express";

import emailQueue from "../queues/emailQueue.js";

const serverAdapter = new ExpressAdapter();

serverAdapter.setBasePath("/admin/queues");

createBullBoard({
    queues: [
        new BullMQAdapter(emailQueue, {
            readOnlyMode: true,
        }),
    ],

    serverAdapter,

    options: {
        uiConfig: {
            boardTitle: "MailFlow Queue Monitor",
        },
    },
});

export default serverAdapter;
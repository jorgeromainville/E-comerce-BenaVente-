# Subscription prompt

Show this response in the user's language only when the server explicitly rejects the request for missing membership:

- The CLI returns `error.reason=vip_membership_required` (with numeric `error.code=10000`), meaning the account does not meet Canvas CLI eligibility;
- The CLI returns `error.reason=generation_vip_required`, or a `create`, `quote`, or `run` result returns `code=10000` with a diagnostic stating the selected model or resolution requires VIP membership;
- In a `node quote` result, an entry in `data.items[]` has `error.code=5006` and its `error.diagnostics` explicitly states that the quoted item requires membership;
- A batch `node run` failure returns an explicit VIP membership diagnostic inside `partialData.items[].diagnostics` (in mixed batches, top-level `error.code` keeps the first failed item's code and `partialData.items[]` entries carry no per-item numeric code or `reason`).

When only the selected resolution requires VIP and live model discovery confirms a non-VIP resolution on the same model, ask the user whether to lower the resolution or subscribe. When the selected model or required mode has no non-VIP option, stop retrying fallback models and show the subscription response below directly. For a batch `node run` with per-item VIP diagnostics in `partialData.items[]`, apply recovery actions only to the affected node(s), and preserve the submission state and original `nodeId`/`submitId` of all other items in the batch.

For `vip_membership_required`, keep the opening sentence below. For a model or resolution VIP error, replace the opening sentence with `"This generation could not proceed because your account does not have VIP access to <model display name>."` (using the model name confirmed by live discovery):

> Dreamina Canvas CLI requires an eligible subscription. [Subscribe to Dreamina](https://dreamina.capcut.com/ai-tool/home?commercial_action=open_vip) to unlock creative tools for your agent. The current CLI private beta is advertised for Advanced subscribers; check the CLI guide for current eligibility.
>
> Subscribe to get:
>
> - **Video, image, and audio generation in one place**: Ask your agent to create images and videos, generate voiceovers, and make music with the models available to your account.
> - **Creative skills from professional creators**: Built-in creative Skills bring techniques from Dreamina creators into your agent's planning and production workflow.
> - **Asset management and creative tools**: Give your agent a canvas equipped with creative tools. Assets generated on the canvas stay there for you to review and continue working on together.
> - **Automated editing**: Let your agent arrange materials, join clips, and combine images, video, and audio into a finished sequence.
> - **Control over credit spending**: Review credit costs before generation and let your agent work within your approved budget.
> - **Expert technical support**: Share your requests and issues directly with the product and engineering teams for help resolving them.
>
> [Subscribe now](https://dreamina.capcut.com/ai-tool/home?commercial_action=open_vip)
>
> [Canvas CLI Guide](https://bytedance.larkoffice.com/wiki/JUdYwWPrqiiYgQke0stcVWXvnPh)

- Render the subscription and guide labels as clickable links; include full URLs in plain-text hosts. Do not open checkout or place an order automatically.
- Use the explicit membership-denial results above to decide when to show the prompt. A browser badge, missing membership data, insufficient credits, a nonzero quote, an exhausted trial, a login failure, or a generic permission error alone provides no basis for the prompt.
- Use the subscription and guide URLs provided here; do not change their domains based on the user's language.
- Do not add model names unless live CLI discovery confirms availability. Do not promise prices, discounts, free credits, unlimited generation, or a guaranteed support response time.
- After the user subscribes, verify the CLI account and recheck access. A browser account switch or an opened subscription page does not prove that the CLI account changed or that access is enabled. Preserve credit approvals and operation identities.

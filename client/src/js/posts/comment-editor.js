import * as validators from "@shared/validation-schemas.js";
import Swal from "sweetalert2";
import { errorMsgs } from "@shared/core-messages.js";

export default async function openCommentEditor(title = "Comment editor", initial = "") {
    return Swal.fire({
        title,
        input: "textarea",
        inputValue: initial,
        inputPlaceholder: "Enter value...",
        showCancelButton: true,
        confirmButtonText: "Submit",

        preConfirm: result => {
            const parsed = validators.commentInputSchema.safeParse({ content: result });

            if (!parsed.success) {
                return Swal.showValidationMessage(parsed.error.issues[0].message);
            }

            if (parsed.data.content === initial) {
                return Swal.showValidationMessage(errorMsgs.noChanges());
            }

            return parsed.data.content;
        }
    });
}
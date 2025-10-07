import { LightningElement, track } from 'lwc';
import upsertCandidate from '@salesforce/apex/CandidateController.upsertCandidate';
import linkFileToCandidate from '@salesforce/apex/CandidateController.linkFileToCandidate';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';

export default class CandidateForm extends LightningElement {
    @track firstName = '';
    @track lastName = '';
    @track email = '';
    @track recordId;
    @track saving = false;
    @track uploading = false;

    // hold uploaded file metadata until submit
    @track uploadedDocumentId;
    @track fileName;
    @track submitted = false;

    get buttonLabel() {
        return this.recordId ? 'Save and Enable Resume Upload' : 'Create Candidate';
    }

    get acceptedFormats() {
        // customize if needed
        return ['.pdf', '.doc', '.docx', '.txt'];
    }
    get acceptedFormatsText() {
        return this.acceptedFormats.join(', ');
    }

    handleChange(event) {
        const { name, value } = event.target;
        if (name === 'firstName') this.firstName = value;
        if (name === 'lastName') this.lastName = value;
        if (name === 'email') this.email = value;
    }

    // unified single-step submit (save candidate + upload already-selected file)
    async handleSubmitAll() {
        // simple client-side validation
        const inputs = this.template.querySelectorAll('lightning-input');
        let allValid = true;
        inputs.forEach((inp) => {
            if (!inp.reportValidity()) {
                allValid = false;
            }
        });
        if (!allValid) return;

        this.saving = true;
        try {
            const id = await upsertCandidate({
                candidateId: this.recordId,
                firstName: this.firstName?.trim(),
                lastName: this.lastName?.trim(),
                email: this.email?.trim()
            });
            this.recordId = id;

            // If a file was uploaded locally (via lightning-file-upload without record-id),
            // it already created a ContentDocument with the community user as owner.
            // We link it to the Candidate record now.
            if (this.uploadedDocumentId) {
                await linkFileToCandidate({ candidateId: this.recordId, contentDocumentId: this.uploadedDocumentId });
            }

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Submitted',
                    message: this.uploadedDocumentId ? 'Candidate and resume submitted successfully.' : 'Candidate submitted successfully.',
                    variant: 'success'
                })
            );

            // Show confirmation message and hide form
            this.submitted = true;
        } catch (e) {
            this.showError(e);
        } finally {
            this.saving = false;
        }
    }

    // when a user selects a file in the single screen, store its ContentDocumentId and show name
    async handleLocalUploadFinished(event) {
        try {
            this.uploading = true;
            const uploadedFiles = event.detail.files || [];
            if (!uploadedFiles.length) return;

            // lightning-file-upload returns ContentDocumentId as documentId
            const file = uploadedFiles[0];
            this.uploadedDocumentId = file.documentId;
            this.fileName = file.name;

            this.dispatchEvent(
                new ShowToastEvent({
                    title: 'Resume selected',
                    message: 'Your resume is ready to be submitted with your details.',
                    variant: 'success'
                })
            );
        } catch (e) {
            this.showError(e);
        } finally {
            this.uploading = false;
        }
    }

    handleReset() {
        this.firstName = '';
        this.lastName = '';
        this.email = '';
        this.recordId = undefined;
        this.uploadedDocumentId = undefined;
        this.fileName = undefined;

        const inputs = this.template.querySelectorAll('lightning-input');
        inputs.forEach((inp) => (inp.value = ''));
        // reset UI validity
        inputs.forEach((inp) => inp.reportValidity());
    }

    showError(e) {
        let message = 'An unexpected error occurred';
        if (e && e.body && e.body.message) {
            message = e.body.message;
        } else if (typeof e === 'string') {
            message = e;
        }
        this.dispatchEvent(
            new ShowToastEvent({
                title: 'Error',
                message,
                variant: 'error'
            })
        );
    }
}

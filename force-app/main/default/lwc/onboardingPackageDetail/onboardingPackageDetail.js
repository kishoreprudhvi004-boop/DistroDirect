import { LightningElement, api, wire, track } from 'lwc';
import { getRecord, getRecordNotifyChange } from 'lightning/uiRecordApi';
import { ShowToastEvent } from 'lightning/platformShowToastEvent';
import { refreshApex } from '@salesforce/apex';
import getOnboardingMilestones from '@salesforce/apex/OnboardingController.getOnboardingMilestones';
import getTrainingModules from '@salesforce/apex/OnboardingController.getTrainingModules';
import updateOnboardingPackage from '@salesforce/apex/OnboardingController.updateOnboardingPackage';
import { NavigationMixin } from 'lightning/navigation';

// Onboarding Package fields
const ONBOARDING_FIELDS = [
    'Onboarding_Package__c.Id',
    'Onboarding_Package__c.Name',
    'Onboarding_Package__c.Tier__c',
    'Onboarding_Package__c.Target_Go_Live_Date__c',
    'Onboarding_Package__c.Status__c',
    'Onboarding_Package__c.Risk_Level__c',
    'Onboarding_Package__c.Percent_Complete__c'
];

export default class OnboardingPackageDetail extends NavigationMixin(LightningElement) {
    @api recordId;
    @track milestones = [];
    @track trainingModules = [];
    @track onboardingData = {};
    @track isEditMode = false;
    @track editableData = {};
    @track isLoading = false;
    @track error = null;

    wiredOnboardingResult;

    // Wire to get onboarding package data - FIXED
    @wire(getRecord, { recordId: '$recordId', fields: ONBOARDING_FIELDS })
    wiredOnboardingPackage(result) {
        this.wiredOnboardingResult = result;
        const { error, data } = result;
        
        if (data) {
            // Fix: data is a single record object, not an array
            this.onboardingData = {
                id: data.id,
                name: data.fields.Name.value,
                tier: data.fields.Tier__c.value,
                targetGoLiveDate: data.fields.Target_Go_Live_Date__c.value,
                status: data.fields.Status__c.value,
                riskLevel: data.fields.Risk_Level__c.value,
                percentComplete: data.fields.Percent_Complete__c.value
            };
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this.onboardingData = {};
        }
    }

    // Wire to get milestones
    @wire(getOnboardingMilestones, { onboardingPackageId: '$recordId' })
    wiredMilestones({ error, data }) {
        if (data) {
            this.milestones = data.map(milestone => ({
                id: milestone.Id,
                name: milestone.Name,
                status: milestone.Status__c,
                dueDate: this.formatDate(milestone.Due_Date__c),
                completedBy: milestone.Completed_By__c,
                notes: milestone.Notes__c,
                statusClass: this.getStatusClass(milestone.Status__c, 'milestone')
            }));
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this.milestones = [];
        }
    }

    // Wire to get training modules
    @wire(getTrainingModules, { onboardingPackageId: '$recordId' })
    wiredTrainingModules({ error, data }) {
        if (data) {
            this.trainingModules = data.map(module => ({
                id: module.Id,
                name: module.Name,
                status: module.Status__c,
                completionDate: this.formatDate(module.Completion_Date__c),
                score: module.Score__c,
                assignedPerson: module.Assigned_Person__c,
                statusClass: this.getStatusClass(module.Status__c, 'training')
            }));
            this.error = undefined;
        } else if (error) {
            this.error = error;
            this.trainingModules = [];
        }
    }

    // Get formatted date
    get formattedGoLiveDate() {
        if (this.onboardingData.targetGoLiveDate) {
            return new Date(this.onboardingData.targetGoLiveDate).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }
        return '';
    }

    // Get progress value for SLDS progress bar
    get progressValue() {
        const percentage = this.isEditMode ? 
            (this.editableData.percentComplete || 0) : 
            (this.onboardingData.percentComplete || 0);
        return Math.max(0, Math.min(100, percentage)); // Ensure value is between 0-100
    }

    // Get progress bar style for SLDS progress bar
    get progressBarStyle() {
        return `width: ${this.progressValue}%`;
    }

    get partnerTierClass() {
        const tier = this.onboardingData.tier;
        switch (tier) {
            case 'Premium':  // Changed to uppercase to match your data
            return 'tier-premium';
        case 'Standard':  // Changed to uppercase
            return 'tier-standard';
            case 'Top':
                return 'field-value tier-top';
            case 'Mid':
                return 'field-value tier-mid';
            case 'Emerging':
                return 'field-value tier-emerging';
            default:
                return 'field-value tier-standard';
        }
    }

    get partnerStatusClass() {
        // This seems to be for partner contact styling
        return 'field-value';
    }

    // Get risk level class for styling
    get riskLevelClass() {
         const risk = this.onboardingData.riskLevel;
            switch (risk) {
                case 'Low':
                    return 'field-value risk-low';
                case 'Medium':
                    return 'field-value risk-medium';
                case 'High':
                    return 'field-value risk-high';
                default:
                    return 'field-value risk-medium';
            }
    }

    // Get tier class for styling
    get tierClass() {
        if (this.onboardingData.tier) {
            switch (this.onboardingData.tier.toLowerCase()) {
                case 'premium':
                    return 'tier-premium';
                case 'standard':
                    return 'tier-standard';
                default:
                    return 'tier-standard';
            }
        }
        return 'tier-standard';
    }

    // Get status class for milestones and training modules
    getStatusClass(status, type) {
        if (!status) return '';
        
        const statusLower = status.toLowerCase().replace(/\s+/g, '-');
        
        if (type === 'milestone') {
            switch (statusLower) {
                case 'complete':
                case 'completed':
                    return 'status-complete';
                case 'in-progress':
                case 'in progress':
                    return 'status-in-progress';
                case 'delayed':
                    return 'status-delayed';
                case 'not-started':
                case 'not started':
                    return 'status-not-started';
                default:
                    return 'status-not-started';
            }
        } else if (type === 'training') {
            switch (statusLower) {
                case 'completed':
                case 'complete':
                    return 'status-complete';
                case 'in-progress':
                case 'in progress':
                    return 'status-in-progress';
                case 'not-started':
                case 'not started':
                    return 'status-not-started';
                default:
                    return 'status-not-started';
            }
        }
        return '';
    }

    // Format date for display
    formatDate(dateValue) {
        if (dateValue) {
            return new Date(dateValue).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        }
        return '-';
    }

    // Handle Add Milestone button click
    handleAddMilestone() {
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Onboarding_Milestone__c',
                actionName: 'new'
            },
            state: {
                defaultFieldValues: `Onboarding_Package__c=${this.recordId}`
            }
        });
    }

    handleAddModule() {
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Training_Module_Completion__c',
                actionName: 'new'
            },
            state: {
                defaultFieldValues: `Onboarding_Package__c=${this.recordId}`
            }
        });
    }

    // Event handlers
    handleEdit() {
        this.isEditMode = true;
        // Initialize editable data with current values
        this.editableData = {
            percentComplete: this.onboardingData.percentComplete || 0
        };
    }

    handleCancel() {
        this.isEditMode = false;
        this.editableData = {}; // Clear editable data
        // Reset form data
        refreshApex(this.wiredOnboardingResult);
    }

    // Handle successful save from lightning-record-edit-form
    handleSuccess(event) {
        this.isLoading = false;
        this.isEditMode = false;
        this.editableData = {}; // Clear editable data
        this.showToast('Success', 'Package updated successfully', 'success');
        
        // Refresh the data to get the latest values
        return refreshApex(this.wiredOnboardingResult).then(() => {
            // Notify other components that the record has changed
            getRecordNotifyChange([{recordId: this.recordId}]);
        });
    }

    // Handle save errors from lightning-record-edit-form
    handleError(event) {
        this.isLoading = false;
        console.error('Save error:', event.detail);
        const errorMessage = event.detail.detail || event.detail.message || 'Unknown error occurred';
        this.showToast('Error', 'Error updating package: ' + errorMessage, 'error');
    }

    // Handle field changes in edit mode
    handleFieldChange(event) {
        const fieldName = event.target.dataset.field;
        const value = event.target.value;
        
        this.editableData = {
            ...this.editableData,
            [fieldName]: value
        };
    }

    // Fixed navigation method for milestone records
    openMilestoneRecord(event) {
        event.preventDefault();
        const recordId = event.target.dataset.id;
        
        if (recordId) {
            this[NavigationMixin.Navigate]({
                type: 'standard__recordPage',
                attributes: {
                    recordId: recordId,
                    objectApiName: 'Onboarding_Milestone__c',
                    actionName: 'view'
                }
            });
        } else {
            console.error('No record ID found for navigation');
        }
    }

    openModuleRecord(event) {
        event.preventDefault();
        const recordId = event.target.dataset.id;
        
        if (recordId) {
            this[NavigationMixin.Navigate]({
                type: 'standard__recordPage',
                attributes: {
                    recordId: recordId,
                    objectApiName: 'Training_Module_Completion__c', // Changed from Training_Module__c
                    actionName: 'view'
                }
            });
        } else {
            console.error('No record ID found for navigation');
        }
    }

    showToast(title, message, variant) {
        const evt = new ShowToastEvent({
            title: title,
            message: message,
            variant: variant
        });
        this.dispatchEvent(evt);
    }
}